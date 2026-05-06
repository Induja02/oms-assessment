const { test, expect } = require('@playwright/test');
const { AuthService } = require('../../src/services/AuthService');
const { OrderService } = require('../../src/services/OrderService');
const { VALID_USERS, ORDER_ITEMS, PRODUCTS } = require('../../src/utils/testData');
const {
    assertStatusCode,
    assertSuccess,
    assertError,
    assertOrderStructure,
    assertOrderItemStructure,
    assertOrderTotalCorrect
} = require('../../src/utils/assertions');

const BASE_URL = 'http://localhost:3001';

test.describe('Integration: Order API', () => {
    let authService;
    let orderService;
    let headers;

    test.beforeEach(async ({ request }) => {
        authService = new AuthService(request, BASE_URL);
        orderService = new OrderService(request, BASE_URL);
        await authService.login(VALID_USERS.admin.email, VALID_USERS.admin.password);
        headers = authService.getAuthHeaders();
    });

    test.describe('Order Creation - Success', () => {
        test('Create order with single item', async () => {
            const { response, body } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            assertStatusCode(response, 201);
            assertSuccess(body);
            assertOrderStructure(body.order);
            expect(body.order.status).toBe('pending_payment');
            expect(body.order.items.length).toBe(1);
        });

        test('Create order with multiple items', async () => {
            const { response, body } = await orderService.createOrder(headers, ORDER_ITEMS.multipleItems);
            assertStatusCode(response, 201);
            assertSuccess(body);
            assertOrderStructure(body.order);
            expect(body.order.items.length).toBe(3);

            // Validate each item structure
            for (const item of body.order.items) {
                assertOrderItemStructure(item);
            }
        });

        test('Order total is correctly calculated', async () => {
            const { body } = await orderService.createOrder(headers, ORDER_ITEMS.multipleItems);
            assertOrderTotalCorrect(body.order);
        });

        test('Order ID follows expected format', async () => {
            const { body } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            expect(body.order.orderId).toMatch(/^ORD-\d+$/);
        });

        test('Order is associated with correct user', async () => {
            const { body } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            expect(body.order.userId).toBe(1); // admin user ID
        });

        test('Order has valid timestamps', async () => {
            const { body } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const createdAt = new Date(body.order.createdAt);
            expect(createdAt.getTime()).not.toBeNaN();
            expect(createdAt.getTime()).toBeLessThanOrEqual(Date.now());
        });
    });

    test.describe('Order Creation - Failure', () => {
        test('Empty items array returns 400', async () => {
            const { response, body } = await orderService.createOrder(headers, ORDER_ITEMS.emptyItems);
            assertStatusCode(response, 400);
            assertError(body, 'Validation Error');
        });

        test('Zero quantity returns 400', async () => {
            const { response, body } = await orderService.createOrder(headers, ORDER_ITEMS.zeroQuantity);
            assertStatusCode(response, 400);
            assertError(body, 'Validation Error');
        });

        test('Negative quantity returns 400', async () => {
            const { response, body } = await orderService.createOrder(headers, ORDER_ITEMS.negativeQuantity);
            assertStatusCode(response, 400);
            assertError(body, 'Validation Error');
        });

        test('Non-existent product returns 404', async () => {
            const { response, body } = await orderService.createOrder(headers, ORDER_ITEMS.invalidProduct);
            assertStatusCode(response, 404);
            assertError(body, 'Not Found');
        });

        test('Out of stock product returns 400', async () => {
            const { response, body } = await orderService.createOrder(headers, ORDER_ITEMS.outOfStock);
            assertStatusCode(response, 400);
            assertError(body, 'Insufficient Stock');
        });

        test('Excessive quantity exceeding stock returns 400', async () => {
            const { response, body } = await orderService.createOrder(headers, ORDER_ITEMS.excessiveQuantity);
            assertStatusCode(response, 400);
            assertError(body, 'Insufficient Stock');
        });

        test('Unauthenticated request returns 401', async ({ request }) => {
            const response = await request.post(`${BASE_URL}/api/orders`, {
                data: { items: ORDER_ITEMS.singleItem }
            });
            expect(response.status()).toBe(401);
        });
    });

    test.describe('Order Retrieval', () => {
        test('Get order by ID returns correct data', async () => {
            // Create order first
            const { body: createBody } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const orderId = createBody.order.orderId;

            // Retrieve it
            const { response, body } = await orderService.getOrder(headers, orderId);
            assertStatusCode(response, 200);
            assertSuccess(body);
            expect(body.order.orderId).toBe(orderId);
        });

        test('Get non-existent order returns 404', async () => {
            const { response, body } = await orderService.getOrder(headers, 'ORD-000000');
            assertStatusCode(response, 404);
            assertError(body, 'Not Found');
        });

        test('User cannot access another user\'s order', async ({ request }) => {
            // Create order as admin
            const { body: createBody } = await orderService.createOrder(headers, ORDER_ITEMS.singleItem);
            const orderId = createBody.order.orderId;

            // Try to access as different user
            const userAuth = new AuthService(request, BASE_URL);
            await userAuth.login(VALID_USERS.user.email, VALID_USERS.user.password);
            const userHeaders = userAuth.getAuthHeaders();

            const userOrderService = new OrderService(request, BASE_URL);
            const { response } = await userOrderService.getOrder(userHeaders, orderId);
            expect(response.status()).toBe(403);
        });

        test('List orders returns only user\'s orders', async () => {
            // Create an order
            await orderService.createOrder(headers, ORDER_ITEMS.singleItem);

            // List orders
            const { response, body } = await orderService.listOrders(headers);
            assertStatusCode(response, 200);
            expect(body.orders.length).toBeGreaterThan(0);
            // All orders belong to current user
            for (const order of body.orders) {
                expect(order.userId).toBe(1);
            }
        });
    });
});
