import { SubscriptionStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import axios from 'axios';
import { config } from '../config/env';
import { SubscriptionService } from './subscription.service';
import { NotificationService, NotificationType } from './notification.service';

export interface InitializePaymentData {
  userId: string;
  planId: string;
  email: string;
  firstName: string;
  lastName: string;
  returnUrl?: string;
  durationMonths?: number;
}

export interface VerifyPaymentData {
  txRef: string;
}

export class PaymentService {
  /**
   * Initialize payment with Chapa
   */
  static async initializePayment(data: InitializePaymentData) {
    const {
      userId,
      planId,
      email,
      firstName,
      lastName,
      returnUrl = `${config.clientUrl}/payment/success`,
      durationMonths = 1,
    } = data;

    // Get plan details
    const plan = await prisma.storagePlan.findUnique({
      where: { id: planId },
    });

    if (!plan) {
      throw new Error('Storage plan not found');
    }

    // Calculate total amount
    if (!Number.isInteger(Number(durationMonths)) || Number(durationMonths) < 1 || Number(durationMonths) > 12) {
      throw new Error('Choose between 1 and 12 months');
    }
    if (plan.priceETB <= 0) throw new Error('This plan is free');
    const amount = plan.priceETB * durationMonths;

    // Generate unique transaction reference
    const txRef = `NEX-${Date.now()}-${userId.substring(0, 8)}`;

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        planId,
        months: Number(durationMonths),
        txRef,
        userId,
        amount,
        currency: 'ETB',
        status: 'PENDING',
        provider: 'CHAPA',
      },
    });

    // Initialize Chapa payment
    try {
      const chapaResponse = await axios.post(
        `${process.env.CHAPA_API_URL || 'https://api.chapa.co/v1'}/transaction/initialize`,
        {
          amount: amount.toString(),
          currency: 'ETB',
          email,
          first_name: firstName,
          last_name: lastName,
          tx_ref: txRef,
          callback_url: `${process.env.API_URL || 'http://localhost:5000'}/api/v1/payments/webhook`,
          return_url: returnUrl,
          customization: {
            title: "NexaDrive",
            description: `${durationMonths} month subscription to ${plan.name} plan`,
          },
          meta: {
            userId,
            planId,
            durationMonths,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (chapaResponse.data.status === 'success') {
        return {
          paymentId: payment.id,
          txRef,
          checkoutUrl: chapaResponse.data.data.checkout_url,
          amount,
          currency: 'ETB',
          plan: {
            id: plan.id,
            name: plan.name,
            priceETB: plan.priceETB,
          },
        };
      } else {
        // Update payment status to failed
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED' },
        });

        throw new Error('Failed to initialize payment with Chapa');
      }
    } catch (error: any) {
      // Update payment status to failed
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED' },
      });

      console.error('Chapa initialization error:', error.response?.data || error.message);
      throw new Error(
        error.response?.data?.message || 'Failed to initialize payment'
      );
    }
  }

  /**
   * Verify payment with Chapa
   */
  static async verifyPayment({ txRef }: VerifyPaymentData) {
    const payment = await prisma.payment.findUnique({ where: { txRef } });
    if (!payment) throw new Error('Payment not found');
    const result = (status: string) => ({ status, message: status === 'SUCCESS' ? 'Payment verified' : 'Payment not confirmed yet', payment: { id: payment.id, txRef, amount: payment.amount, status } });
    if (payment.status === 'SUCCESS') return result('SUCCESS');

    const response = await axios.get(
      `${process.env.CHAPA_API_URL || 'https://api.chapa.co/v1'}/transaction/verify/${encodeURIComponent(txRef)}`,
      { headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` } },
    );
    const paid = response.data?.data;
    if (response.data?.status !== 'success' || paid?.status !== 'success') return result('PENDING');
    if (Number(paid.amount) < payment.amount || paid.currency !== 'ETB') throw new Error('Paid amount does not match');
    if (!payment.planId) throw new Error('This payment has no plan');

    // Claim the payment first, so it can never activate twice
    const claim = await prisma.payment.updateMany({
      where: { id: payment.id, status: { not: 'SUCCESS' } },
      data: { status: 'SUCCESS' },
    });
    if (!claim.count) return result('SUCCESS');

    try {
      const active = { userId: payment.userId, status: SubscriptionStatus.ACTIVE };
      const old = await prisma.subscription.findFirst({ where: active });
      await prisma.subscription.updateMany({ where: active, data: { status: SubscriptionStatus.CANCELED } });
      const subscription = await SubscriptionService.createSubscription({
        userId: payment.userId, planId: payment.planId, durationMonths: payment.months ?? 1,
      });
      // Keep the days already paid for when buying the same plan again
      const left = old?.planId === payment.planId && old.endDate ? old.endDate.getTime() - Date.now() : 0;
      if (left > 0 && subscription.endDate) {
        await prisma.subscription.update({
          where: { id: subscription.id },
          data: { endDate: new Date(subscription.endDate.getTime() + left) },
        });
      }
      await prisma.payment.update({ where: { id: payment.id }, data: { subscriptionId: subscription.id } });
      await NotificationService.createNotification({
        userId: payment.userId,
        title: 'Payment Successful',
        message: `Your ${subscription.plan.name} plan is now active.`,
        type: NotificationType.QUOTA_ALERT,
      });
      return result('SUCCESS');
    } catch (error) {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'PENDING' } });
      throw error;
    }
  }

  // The message is never trusted: it only says which payment to check with Chapa
  static async handleWebhook(payload: any) {
    const txRef = payload?.tx_ref ?? payload?.trx_ref;
    if (typeof txRef !== 'string') throw new Error('Transaction reference is required');
    return PaymentService.verifyPayment({ txRef });
  }

  /**
   * Get user's payment history
   */
  static async getUserPayments(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where: { userId },
        skip,
        take: Number(limit) || 50,
        orderBy: { createdAt: 'desc' },
        include: {
          subscription: {
            include: {
              plan: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      }),
      prisma.payment.count({ where: { userId } }),
    ]);

    return {
      payments: payments.map(p => ({
        id: p.id,
        txRef: p.txRef,
        amount: p.amount,
        currency: p.currency,
        status: p.status,
        provider: p.provider,
        createdAt: p.createdAt,
        subscription: p.subscription
          ? {
              id: p.subscription.id,
              planName: p.subscription.plan.name,
              startDate: p.subscription.startDate,
              endDate: p.subscription.endDate,
            }
          : null,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get payment by ID
   */
  static async getPaymentById(userId: string, paymentId: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        subscription: {
          include: {
            plan: true,
          },
        },
      },
    });

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.userId !== userId) {
      throw new Error('Unauthorized to view this payment');
    }

    return {
      id: payment.id,
      txRef: payment.txRef,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      provider: payment.provider,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
      subscription: payment.subscription
        ? {
            id: payment.subscription.id,
            planName: payment.subscription.plan.name,
            startDate: payment.subscription.startDate,
            endDate: payment.subscription.endDate,
            status: payment.subscription.status,
          }
        : null,
    };
  }

  /**
   * Get payment statistics (admin)
   */
  static async getPaymentStats() {
    const [
      totalPayments,
      successfulPayments,
      failedPayments,
      pendingPayments,
      totalRevenue,
      revenueByProvider,
    ] = await Promise.all([
      prisma.payment.count(),
      prisma.payment.count({ where: { status: 'SUCCESS' } }),
      prisma.payment.count({ where: { status: 'FAILED' } }),
      prisma.payment.count({ where: { status: 'PENDING' } }),
      prisma.payment.aggregate({
        where: { status: 'SUCCESS' },
        _sum: { amount: true },
      }),
      prisma.payment.groupBy({
        by: ['provider'],
        where: { status: 'SUCCESS' },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    return {
      total: totalPayments,
      successful: successfulPayments,
      failed: failedPayments,
      pending: pendingPayments,
      revenue: {
        total: totalRevenue._sum.amount || 0,
        byProvider: revenueByProvider.map(p => ({
          provider: p.provider,
          amount: p._sum.amount || 0,
          count: p._count,
        })),
      },
    };
  }
}
