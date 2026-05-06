/**
 * Test Data - Centralized test data for all test scenarios
 */

const VALID_USERS = {
    admin: { email: 'admin@oms.com', password: 'Admin@123' },
    user: { email: 'user@oms.com', password: 'User@123' }
};

const INVALID_USERS = {
    wrongPassword: { email: 'admin@oms.com', password: 'WrongPass' },
    wrongEmail: { email: 'nonexistent@oms.com', password: 'Admin@123' },
    emptyEmail: { email: '', password: 'Admin@123' },
    emptyPassword: { email: 'admin@oms.com', password: '' },
    emptyBoth: { email: '', password: '' },
    sqlInjection: { email: "admin' OR '1'='1", password: "' OR '1'='1" }
};

const PRODUCTS = {
    wirelessMouse: { id: 1, name: 'Wireless Mouse', price: 29.99 },
    mechanicalKeyboard: { id: 2, name: 'Mechanical Keyboard', price: 89.99 },
    usbHub: { id: 3, name: 'USB-C Hub', price: 45.00 },
    monitor: { id: 4, name: '27" Monitor', price: 349.99 },
    laptopStand: { id: 5, name: 'Laptop Stand', price: 59.99, stock: 0 } // Out of stock
};

const ORDER_ITEMS = {
    singleItem: [{ productId: 1, quantity: 2 }],
    multipleItems: [
        { productId: 1, quantity: 1 },
        { productId: 2, quantity: 1 },
        { productId: 3, quantity: 2 }
    ],
    outOfStock: [{ productId: 5, quantity: 1 }],
    invalidProduct: [{ productId: 999, quantity: 1 }],
    zeroQuantity: [{ productId: 1, quantity: 0 }],
    negativeQuantity: [{ productId: 1, quantity: -1 }],
    emptyItems: [],
    excessiveQuantity: [{ productId: 4, quantity: 999 }]
};

const PAYMENT_CARDS = {
    valid: '4111111111111111',
    declined: '4111111111110000',      // Ends in 0000 = declined
    timeout: '4111111111119999',        // Ends in 9999 = timeout
    anotherValid: '5500000000000004'
};

const PAYMENT_METHODS = {
    creditCard: 'credit_card',
    debitCard: 'debit_card',
    upi: 'upi'
};

module.exports = {
    VALID_USERS,
    INVALID_USERS,
    PRODUCTS,
    ORDER_ITEMS,
    PAYMENT_CARDS,
    PAYMENT_METHODS
};
