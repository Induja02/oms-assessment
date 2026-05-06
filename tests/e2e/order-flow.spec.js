const { test, expect } = require('@playwright/test');
const { AuthService } = require('../../src/services/AuthService');
const { OrderService } = require('../../src/services/OrderService');
const { PaymentService } = require('../../src/services/PaymentService');
const { VALID_USERS, ORDER_ITEMS, PAYMENT_CARDS, PAYMENT_METHODS } = require('../../src/utils/testData');
const {
    assertSuccess,
    assertOrderStructure,
    assertOrderTotalCorrect,
    assertPaymentStructure,
    assertLoginResponseStructure
} = require('../../src/utils/assertions');

const BASE_URL = 'http://localhost:3001';

test.describe('E2E: Complete Order Flow', () => {
    let authService;
    let orderService;
    let paymentService;

    test.beforeEach(async ({ request }) => {
        authService = new AuthService(request, BASE_URL);
        orderService = new OrderService(request, BASE_URL);
        paymentService = new PaymentService(request, BASE_URL);
    });

    test('Complete happy path: Login → Create Order → Pay → Confirm', async () => {
        // Step 1: Login
        const { response: loginRes, body: loginBody } = await authService.login(
            VALID_USERS.admin.email,
            VALID_USERS.admin.password
        );
        expect(loginRes.status()).toBe(200);
        assertSuccess(loginBody);
        assertLoginResponseStructure(loginBody);
        expect(authService.isAuthenticated()).toBe(true);

        // Step 2: Create Order
        const headers = authService.getAuthHeaders();
        const { response: orderRes, body: orderBody } = await orderService.createOrder(
            headers,
            ORDER_ITEMS.multipleItems
        );
        expect(orderRes.status()).toBe(201);
        assertSuccess(orderBody);
        assertOrderStructure(orderBody.order);
        assertOrderTotalCorrect(orderBody.order);
        expect(orderBody.order.status).toBe('pending_payment');

        const orderId = orderBody.order.orderId;

        // Step 3: Process Payment
        const { response: payRes, body: payBody } = await paymentService.processPayment(
            headers,
            orderId,
            PAYMENT_METHODS.creditCard,
            PAYMENT_CARDS.valid
        );
        expect(payRes.status()).toBe(200);
        assertSuccess(payBody);
        assertPaymentStructure(payBody.payment);
        expect(payBody.payment.status).toBe('completed');
        expect(payBody.payment.amount).toBe(orderBody.order.totalAmount);

        // Step 4: Validate Order Confirmation
        const { response: confirmRes, body: confirmBody } = await orderService.getOrder(headers, orderId);
        expect(confirmRes.status()).toBe(200);
        expect(confirmBody.order.status).toBe('confirmed');
        expect(confirmBody.order.paymentId).toBe(payBody.payment.paymentId);
    });

    test('Multi-item order with correct total calculation', async () => {
        // Login
        await authService.login(VALID_USERS.admin.email, VALID_USERS.admin.password);
        const headers = authService.getAuthHeaders();

        // Create order with multiple items
        const items = [
            { productId: 1, quantity: 3 },  // 29.99 * 3 = 89.97
            { productId: 3, quantity: 2 }   // 45.00 * 2 = 90.00
        ];
        const expectedTotal = parseFloat((29.99 * 3 + 45.00 * 2).toFixed(2)); // 179.97

        const { body: orderBody } = await orderService.createOrder(headers, items);
        expect(orderBody.order.totalAmount).toBe(expectedTotal);
        expect(orderBody.order.items.length).toBe(2);

        // Validate each item total
        expect(orderBody.order.items[0].itemTotal).toBe(parseFloat((29.99 * 3).toFixed(2)));
        expect(orderBody.order.items[1].itemTotal).toBe(parseFloat((45.00 * 2).toFixed(2)));
    });

    test('Order flow with second user account', async () => {
        // Login as different user
        const { body: loginBody } = await authService.login(
            VALID_USERS.user.email,
            VALID_USERS.user.password
        );
        expect(loginBody.user.email).toBe(VALID_USERS.user.email);

        const headers = authService.getAuthHeaders();

        // Create and pay for order
        const { body: orderBody } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
        expect(orderBody.order.userId).toBe(loginBody.user.id);

        const { body: payBody } = await paymentService.processPayment(
            headers,
            orderBody.order.orderId,
            PAYMENT_METHODS.debitCard,
            PAYMENT_CARDS.anotherValid
        );
        expect(payBody.order.status).toBe('confirmed');
    });
});
