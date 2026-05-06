const { test, expect } = require('@playwright/test');
const { AuthService } = require('../../src/services/AuthService');
const { OrderService } = require('../../src/services/OrderService');
const { PaymentService } = require('../../src/services/PaymentService');
const { DatabaseService } = require('../../src/services/DatabaseService');
const { VALID_USERS, ORDER_ITEMS, PAYMENT_CARDS, PAYMENT_METHODS } = require('../../src/utils/testData');
const { assertDBMatchesAPI } = require('../../src/utils/assertions');

const BASE_URL = 'http://localhost:3001';

test.describe('Task 3: Database Validation - Data Consistency', () => {
    let authService;
    let orderService;
    let paymentService;
    let dbService;
    let headers;

    test.beforeEach(async ({ request }) => {
        authService = new AuthService(request, BASE_URL);
        orderService = new OrderService(request, BASE_URL);
        paymentService = new PaymentService(request, BASE_URL);
        dbService = new DatabaseService(request, BASE_URL);

        await authService.login(VALID_USERS.admin.email, VALID_USERS.admin.password);
        headers = authService.getAuthHeaders();
    });

    test.describe('Order Created → DB Entry Validated', () => {
        test('Order record exists in DB after creation', async () => {
            // Create order via API
            const { body: apiResponse } = await orderService.createOrder(headers, ORDER_ITEMS.multipleItems);
            const orderId = apiResponse.order.orderId;

            // Validate in DB
            const { response, body } = await dbService.getOrderFromDB(orderId);
            expect(response.status()).toBe(200);
            expect(body.source).toBe('database');
            expect(body.record).not.toBeNull();
            expect(body.record.orderId).toBe(orderId);
        });

        test('DB record matches API response exactly', async () => {
            // Create order via API
            const { body: apiResponse } = await orderService.createOrder(headers, ORDER_ITEMS.multipleItems);
            const apiOrder = apiResponse.order;

            // Get DB record
            const { body: dbResponse } = await dbService.getOrderFromDB(apiOrder.orderId);
            const dbOrder = dbResponse.record;

            // Cross-validate
            assertDBMatchesAPI(dbOrder, apiOrder);
            expect(dbOrder.userId).toBe(apiOrder.userId);
            expect(dbOrder.createdAt).toBe(apiOrder.createdAt);
        });

        test('Order status in DB is pending_payment after creation', async () => {
            const { body: apiResponse } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const orderId = apiResponse.order.orderId;

            const result = await dbService.validateOrderInDB(orderId, {
                status: 'pending_payment',
                totalAmount: apiResponse.order.totalAmount,
                userId: 1,
                itemCount: 1
            });

            expect(result.allPassed).toBe(true);
            expect(result.validations.exists).toBe(true);
            expect(result.validations.source).toBe(true);
            expect(result.validations.statusMatch).toBe(true);
            expect(result.validations.amountMatch).toBe(true);
            expect(result.validations.userMatch).toBe(true);
            expect(result.validations.itemCountMatch).toBe(true);
        });

        test('Order status in DB changes to confirmed after payment', async () => {
            // Create order
            const { body: orderBody } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const orderId = orderBody.order.orderId;

            // Verify pending state in DB
            const beforePayment = await dbService.validateOrderInDB(orderId, {
                status: 'pending_payment',
                totalAmount: orderBody.order.totalAmount,
                userId: 1,
                itemCount: 1
            });
            expect(beforePayment.validations.statusMatch).toBe(true);

            // Process payment
            await paymentService.processPayment(
                headers, orderId, PAYMENT_METHODS.creditCard, PAYMENT_CARDS.valid
            );

            // Verify confirmed state in DB
            const afterPayment = await dbService.validateOrderInDB(orderId, {
                status: 'confirmed',
                totalAmount: orderBody.order.totalAmount,
                userId: 1,
                itemCount: 1
            });
            expect(afterPayment.validations.statusMatch).toBe(true);
        });
    });

    test.describe('Payment Record Validation', () => {
        test('Successful payment creates DB record', async () => {
            // Create order and pay
            const { body: orderBody } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const orderId = orderBody.order.orderId;

            await paymentService.processPayment(
                headers, orderId, PAYMENT_METHODS.creditCard, PAYMENT_CARDS.valid
            );

            // Validate payment in DB
            const result = await dbService.validatePaymentInDB(orderId, 'completed');
            expect(result.allPassed).toBe(true);
            expect(result.latestPayment.orderId).toBe(orderId);
            expect(result.latestPayment.amount).toBe(orderBody.order.totalAmount);
        });

        test('Declined payment creates DB record with declined status', async () => {
            const { body: orderBody } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const orderId = orderBody.order.orderId;

            await paymentService.processPayment(
                headers, orderId, PAYMENT_METHODS.creditCard, PAYMENT_CARDS.declined
            );

            // Validate declined payment in DB
            const result = await dbService.validatePaymentInDB(orderId, 'declined');
            expect(result.allPassed).toBe(true);
            expect(result.latestPayment.status).toBe('declined');
        });

        test('No payment record exists for unpaid order', async () => {
            const { body: orderBody } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const orderId = orderBody.order.orderId;

            // Check DB for payments - should be empty
            const { body } = await dbService.getPaymentsFromDB(orderId);
            expect(body.records.length).toBe(0);
        });
    });

    test.describe('Stock/Inventory Consistency', () => {
        test('Product stock is reduced after order creation', async () => {
            const productId = 2; // Mechanical Keyboard, initial stock: 50

            // Get initial stock
            const { body: beforeOrder } = await dbService.getProductFromDB(productId);
            const initialStock = beforeOrder.record.stock;

            // Create order with quantity 3
            const items = [{ productId: productId, quantity: 3 }];
            await orderService.createOrder(headers, items);

            // Verify stock reduced
            const stockResult = await dbService.validateStockDeduction(productId, initialStock - 3);
            expect(stockResult.stockCorrect).toBe(true);
            expect(stockResult.currentStock).toBe(initialStock - 3);
        });

        test('Stock deduction matches ordered quantity exactly', async () => {
            const productId = 3; // USB-C Hub, initial stock: 30

            // Get initial stock
            const { body: before } = await dbService.getProductFromDB(productId);
            const initialStock = before.record.stock;

            // Order different quantities
            await orderService.createOrder(headers, [{ productId, quantity: 5 }]);

            const { body: after } = await dbService.getProductFromDB(productId);
            expect(after.record.stock).toBe(initialStock - 5);
        });
    });

    test.describe('Cross-Service Data Integrity', () => {
        test('Payment amount in DB matches order total in DB', async () => {
            // Full flow
            const { body: orderBody } = await orderService.createOrder(headers, ORDER_ITEMS.multipleItems);
            const orderId = orderBody.order.orderId;

            await paymentService.processPayment(
                headers, orderId, PAYMENT_METHODS.creditCard, PAYMENT_CARDS.valid
            );

            // Get both records from DB
            const { body: orderDB } = await dbService.getOrderFromDB(orderId);
            const { body: paymentDB } = await dbService.getPaymentsFromDB(orderId);

            // Cross-validate
            const orderTotal = orderDB.record.totalAmount;
            const paymentAmount = paymentDB.records[0].amount;
            expect(paymentAmount).toBe(orderTotal);
        });

        test('Payment ID in order record matches actual payment record', async () => {
            const { body: orderBody } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const orderId = orderBody.order.orderId;

            await paymentService.processPayment(
                headers, orderId, PAYMENT_METHODS.creditCard, PAYMENT_CARDS.valid
            );

            // Get order from DB (should have paymentId)
            const { body: orderDB } = await dbService.getOrderFromDB(orderId);
            const { body: paymentDB } = await dbService.getPaymentsFromDB(orderId);

            expect(orderDB.record.paymentId).toBe(paymentDB.records[0].paymentId);
        });
    });
});
