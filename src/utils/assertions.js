const { expect } = require('@playwright/test');

function assertStatusCode(response, expectedCode) {
    expect(response.status()).toBe(expectedCode);
}

function assertSuccess(body) {
    expect(body.success).toBe(true);
}

function assertError(body, expectedError) {
    expect(body.error).toBe(expectedError);
}

function assertOrderStructure(order) {
    expect(order).toHaveProperty('orderId');
    expect(order).toHaveProperty('userId');
    expect(order).toHaveProperty('items');
    expect(order).toHaveProperty('totalAmount');
    expect(order).toHaveProperty('status');
    expect(order).toHaveProperty('createdAt');
    expect(order.orderId).toMatch(/^ORD-\d+$/);
    expect(Array.isArray(order.items)).toBe(true);
    expect(order.items.length).toBeGreaterThan(0);
}

function assertOrderItemStructure(item) {
    expect(item).toHaveProperty('productId');
    expect(item).toHaveProperty('productName');
    expect(item).toHaveProperty('quantity');
    expect(item).toHaveProperty('unitPrice');
    expect(item).toHaveProperty('itemTotal');
    expect(item.quantity).toBeGreaterThan(0);
    expect(item.unitPrice).toBeGreaterThan(0);
    expect(item.itemTotal).toBe(parseFloat((item.unitPrice * item.quantity).toFixed(2)));
}

function assertOrderTotalCorrect(order) {
    const calculatedTotal = order.items.reduce((sum, item) => sum + item.itemTotal, 0);
    expect(order.totalAmount).toBe(parseFloat(calculatedTotal.toFixed(2)));
}

function assertPaymentStructure(payment) {
    expect(payment).toHaveProperty('paymentId');
    expect(payment).toHaveProperty('orderId');
    expect(payment).toHaveProperty('amount');
    expect(payment).toHaveProperty('status');
    expect(payment).toHaveProperty('processedAt');
    expect(payment.paymentId).toMatch(/^PAY-\d+$/);
}

function assertLoginResponseStructure(body) {
    expect(body).toHaveProperty('success');
    expect(body).toHaveProperty('user');
    expect(body).toHaveProperty('token');
    expect(body).toHaveProperty('expiresIn');
    expect(body.user).toHaveProperty('id');
    expect(body.user).toHaveProperty('email');
    expect(body.token).toBeTruthy();
}

function assertDBMatchesAPI(dbRecord, apiRecord) {
    expect(dbRecord.orderId).toBe(apiRecord.orderId);
    expect(dbRecord.totalAmount).toBe(apiRecord.totalAmount);
    expect(dbRecord.status).toBe(apiRecord.status);
    expect(dbRecord.items.length).toBe(apiRecord.items.length);
}

module.exports = {
    assertStatusCode,
    assertSuccess,
    assertError,
    assertOrderStructure,
    assertOrderItemStructure,
    assertOrderTotalCorrect,
    assertPaymentStructure,
    assertLoginResponseStructure,
    assertDBMatchesAPI
};
