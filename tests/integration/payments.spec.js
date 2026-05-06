const { test, expect } = require('@playwright/test');
const { AuthService } = require('../../src/services/AuthService');
const { OrderService } = require('../../src/services/OrderService');
const { PaymentService } = require('../../src/services/PaymentService');
const { VALID_USERS, ORDER_ITEMS, PAYMENT_CARDS, PAYMENT_METHODS } = require('../../src/utils/testData');
const { assertStatusCode, assertSuccess, assertPaymentStructure } = require('../../src/utils/assertions');

const BASE_URL = 'http://localhost:3001';

test.describe('Integration: Payment API', () => {
    let authService;
    let orderService;
    let paymentService;
    let headers;
    let testOrderId;

    test.beforeEach(async ({ request }) => {
        authService = new AuthService(request, BASE_URL);
        orderService = new OrderService(request, BASE_URL);
        paymentService = new PaymentService(request, BASE_URL);

        await authService.login(VALID_USERS.admin.email, VALID_USERS.admin.password);
        headers = authService.getAuthHeaders();

        // Create a fresh order for each payment test
        const { body } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
        testOrderId = body.order.orderId;
    });

    test.describe('Successful Payment', () => {
        test('Payment with valid card succeeds', async () => {
            const { response, body } = await paymentService.processPayment(
                headers,
                testOrderId,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.valid
            );
            assertStatusCode(response, 200);
            assertSuccess(body);
            assertPaymentStructure(body.payment);
            expect(body.payment.status).toBe('completed');
            expect(body.payment.orderId).toBe(testOrderId);
        });

        test('Order status changes to confirmed after payment', async () => {
            const { body } = await paymentService.processPayment(
                headers,
                testOrderId,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.valid
            );
            expect(body.order.status).toBe('confirmed');
            expect(body.order.paymentId).toBe(body.payment.paymentId);
        });

        test('Payment amount matches order total', async () => {
            // Get order details first
            const { body: orderBody } = await orderService.getOrder(headers, testOrderId);
            const orderTotal = orderBody.order.totalAmount;

            // Process payment
            const { body: payBody } = await paymentService.processPayment(
                headers,
                testOrderId,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.valid
            );
            expect(payBody.payment.amount).toBe(orderTotal);
        });

        test('Payment with debit card succeeds', async () => {
            const { response, body } = await paymentService.processPayment(
                headers,
                testOrderId,
                PAYMENT_METHODS.debitCard,
                PAYMENT_CARDS.anotherValid
            );
            assertStatusCode(response, 200);
            expect(body.payment.paymentMethod).toBe(PAYMENT_METHODS.debitCard);
        });
    });

    test.describe('Payment Failures', () => {
        test('Declined card returns 402', async () => {
            const { response, body } = await paymentService.processPayment(
                headers,
                testOrderId,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.declined
            );
            assertStatusCode(response, 402);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Payment Declined');
            expect(body.payment.status).toBe('declined');
            expect(body.payment.reason).toBe('Insufficient funds');
        });

        test('Gateway timeout returns 504', async () => {
            const { response, body } = await paymentService.processPayment(
                headers,
                testOrderId,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.timeout
            );
            assertStatusCode(response, 504);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Gateway Timeout');
        });

        test('Payment for non-existent order returns 404', async () => {
            const { response, body } = await paymentService.processPayment(
                headers,
                'ORD-000000',
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.valid
            );
            assertStatusCode(response, 404);
            expect(body.error).toBe('Not Found');
        });

        test('Duplicate payment on confirmed order returns 400', async () => {
            // Pay first time
            await paymentService.processPayment(
                headers,
                testOrderId,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.valid
            );

            // Try to pay again
            const { response, body } = await paymentService.processPayment(
                headers,
                testOrderId,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.valid
            );
            assertStatusCode(response, 400);
            expect(body.error).toBe('Invalid State');
        });

        test('Missing orderId returns 400', async () => {
            const { response, body } = await paymentService.processPayment(
                headers,
                undefined,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.valid
            );
            assertStatusCode(response, 400);
            expect(body.error).toBe('Validation Error');
        });

        test('Missing payment method returns 400', async () => {
            const { response, body } = await paymentService.processPayment(
                headers,
                testOrderId,
                undefined,
                PAYMENT_CARDS.valid
            );
            assertStatusCode(response, 400);
            expect(body.error).toBe('Validation Error');
        });
    });

    test.describe('Payment Authorization', () => {
        test('Payment by different user returns 403', async ({ request }) => {
            // Login as different user
            const userAuth = new AuthService(request, BASE_URL);
            await userAuth.login(VALID_USERS.user.email, VALID_USERS.user.password);
            const userHeaders = userAuth.getAuthHeaders();

            const userPayment = new PaymentService(request, BASE_URL);
            const { response } = await userPayment.processPayment(
                userHeaders,
                testOrderId,
                PAYMENT_METHODS.creditCard,
                PAYMENT_CARDS.valid
            );
            expect(response.status()).toBe(403);
        });

        test('Unauthenticated payment returns 401', async ({ request }) => {
            const response = await request.post(`${BASE_URL}/api/payments`, {
                data: {
                    orderId: testOrderId,
                    paymentMethod: PAYMENT_METHODS.creditCard,
                    cardNumber: PAYMENT_CARDS.valid
                }
            });
            expect(response.status()).toBe(401);
        });
    });
});
