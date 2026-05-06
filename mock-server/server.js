const express = require('express');
const app = express();
const PORT = 3001;

app.use(express.json());

// ═══════════════════════════════════════════════════════════════
// In-Memory Database (simulates real DB)
// ═══════════════════════════════════════════════════════════════
const db = {
    users: [
        { id: 1, email: 'admin@oms.com', password: 'Admin@123', token: null },
        { id: 2, email: 'user@oms.com', password: 'User@123', token: null }
    ],
    products: [
        { id: 1, name: 'Wireless Mouse', price: 29.99, stock: 100 },
        { id: 2, name: 'Mechanical Keyboard', price: 89.99, stock: 50 },
        { id: 3, name: 'USB-C Hub', price: 45.00, stock: 30 },
        { id: 4, name: '27" Monitor', price: 349.99, stock: 15 },
        { id: 5, name: 'Laptop Stand', price: 59.99, stock: 0 } // Out of stock
    ],
    orders: [],
    payments: []
};

let orderIdCounter = 1000;
let paymentIdCounter = 5000;

// ═══════════════════════════════════════════════════════════════
// Middleware: Token Authentication
// ═══════════════════════════════════════════════════════════════
function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized', message: 'Missing or invalid token' });
    }

    const token = authHeader.split(' ')[1];
    const user = db.users.find(u => u.token === token);
    if (!user) {
        return res.status(401).json({ error: 'Unauthorized', message: 'Invalid or expired token' });
    }

    req.user = user;
    next();
}

// ═══════════════════════════════════════════════════════════════
// AUTH ENDPOINTS
// ═══════════════════════════════════════════════════════════════

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Email and password are required'
        });
    }

    const user = db.users.find(u => u.email === email && u.password === password);
    if (!user) {
        return res.status(401).json({
            error: 'Authentication Failed',
            message: 'Invalid email or password'
        });
    }

    // Generate token
    const token = `token_${user.id}_${Date.now()}`;
    user.token = token;

    return res.status(200).json({
        success: true,
        user: { id: user.id, email: user.email },
        token: token,
        expiresIn: 3600
    });
});

// POST /api/auth/logout
app.post('/api/auth/logout', authenticate, (req, res) => {
    req.user.token = null;
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
});

// ═══════════════════════════════════════════════════════════════
// PRODUCT ENDPOINTS
// ═══════════════════════════════════════════════════════════════

// GET /api/products
app.get('/api/products', authenticate, (req, res) => {
    return res.status(200).json({
        success: true,
        products: db.products,
        total: db.products.length
    });
});

// GET /api/products/:id
app.get('/api/products/:id', authenticate, (req, res) => {
    const product = db.products.find(p => p.id === parseInt(req.params.id));
    if (!product) {
        return res.status(404).json({ error: 'Not Found', message: 'Product not found' });
    }
    return res.status(200).json({ success: true, product });
});

// ═══════════════════════════════════════════════════════════════
// ORDER ENDPOINTS
// ═══════════════════════════════════════════════════════════════

// POST /api/orders
app.post('/api/orders', authenticate, (req, res) => {
    const { items } = req.body;

    // Validation
    if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Order must contain at least one item'
        });
    }

    // Validate each item
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
        if (!item.productId || !item.quantity) {
            return res.status(400).json({
                error: 'Validation Error',
                message: 'Each item must have productId and quantity'
            });
        }

        if (item.quantity <= 0) {
            return res.status(400).json({
                error: 'Validation Error',
                message: 'Quantity must be greater than zero'
            });
        }

        const product = db.products.find(p => p.id === item.productId);
        if (!product) {
            return res.status(404).json({
                error: 'Not Found',
                message: `Product with ID ${item.productId} not found`
            });
        }

        if (product.stock < item.quantity) {
            return res.status(400).json({
                error: 'Insufficient Stock',
                message: `Product "${product.name}" has only ${product.stock} units available`
            });
        }

        const itemTotal = product.price * item.quantity;
        totalAmount += itemTotal;

        orderItems.push({
            productId: product.id,
            productName: product.name,
            quantity: item.quantity,
            unitPrice: product.price,
            itemTotal: parseFloat(itemTotal.toFixed(2))
        });
    }

    // Create order
    const order = {
        orderId: `ORD-${++orderIdCounter}`,
        userId: req.user.id,
        items: orderItems,
        totalAmount: parseFloat(totalAmount.toFixed(2)),
        status: 'pending_payment',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    db.orders.push(order);

    // Reduce stock
    for (const item of items) {
        const product = db.products.find(p => p.id === item.productId);
        product.stock -= item.quantity;
    }

    return res.status(201).json({
        success: true,
        order: order
    });
});

// GET /api/orders/:orderId
app.get('/api/orders/:orderId', authenticate, (req, res) => {
    const order = db.orders.find(o => o.orderId === req.params.orderId);
    if (!order) {
        return res.status(404).json({ error: 'Not Found', message: 'Order not found' });
    }

    // Only allow users to see their own orders
    if (order.userId !== req.user.id) {
        return res.status(403).json({ error: 'Forbidden', message: 'Access denied' });
    }

    return res.status(200).json({ success: true, order });
});

// GET /api/orders (list user's orders)
app.get('/api/orders', authenticate, (req, res) => {
    const userOrders = db.orders.filter(o => o.userId === req.user.id);
    return res.status(200).json({
        success: true,
        orders: userOrders,
        total: userOrders.length
    });
});

// ═══════════════════════════════════════════════════════════════
// PAYMENT ENDPOINTS
// ═══════════════════════════════════════════════════════════════

// POST /api/payments
app.post('/api/payments', authenticate, (req, res) => {
    const { orderId, paymentMethod, cardNumber } = req.body;

    // Validation
    if (!orderId || !paymentMethod) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'orderId and paymentMethod are required'
        });
    }

    const order = db.orders.find(o => o.orderId === orderId);
    if (!order) {
        return res.status(404).json({ error: 'Not Found', message: 'Order not found' });
    }

    if (order.status !== 'pending_payment') {
        return res.status(400).json({
            error: 'Invalid State',
            message: `Order is already in "${order.status}" state`
        });
    }

    if (order.userId !== req.user.id) {
        return res.status(403).json({ error: 'Forbidden', message: 'Access denied' });
    }

    // Simulate payment scenarios based on card number
    // Card ending in 0000 = declined
    // Card ending in 9999 = timeout
    // All others = success
    if (cardNumber && cardNumber.endsWith('0000')) {
        const failedPayment = {
            paymentId: `PAY-${++paymentIdCounter}`,
            orderId: orderId,
            amount: order.totalAmount,
            status: 'declined',
            reason: 'Insufficient funds',
            processedAt: new Date().toISOString()
        };
        db.payments.push(failedPayment);

        return res.status(402).json({
            success: false,
            error: 'Payment Declined',
            message: 'Card was declined due to insufficient funds',
            payment: failedPayment
        });
    }

    if (cardNumber && cardNumber.endsWith('9999')) {
        return res.status(504).json({
            success: false,
            error: 'Gateway Timeout',
            message: 'Payment gateway did not respond in time'
        });
    }

    // Successful payment
    const payment = {
        paymentId: `PAY-${++paymentIdCounter}`,
        orderId: orderId,
        amount: order.totalAmount,
        paymentMethod: paymentMethod,
        status: 'completed',
        processedAt: new Date().toISOString()
    };
    db.payments.push(payment);

    // Update order status
    order.status = 'confirmed';
    order.paymentId = payment.paymentId;
    order.updatedAt = new Date().toISOString();

    return res.status(200).json({
        success: true,
        payment: payment,
        order: order
    });
});

// ═══════════════════════════════════════════════════════════════
// DB INSPECTION ENDPOINT (for test validation)
// ═══════════════════════════════════════════════════════════════

// GET /api/db/orders/:orderId - Direct DB record (simulates DB query)
app.get('/api/db/orders/:orderId', (req, res) => {
    const order = db.orders.find(o => o.orderId === req.params.orderId);
    if (!order) {
        return res.status(404).json({ error: 'Not Found', message: 'No DB record found' });
    }
    return res.status(200).json({ source: 'database', record: order });
});

// GET /api/db/payments/:orderId - Direct DB payment record
app.get('/api/db/payments/:orderId', (req, res) => {
    const payments = db.payments.filter(p => p.orderId === req.params.orderId);
    return res.status(200).json({ source: 'database', records: payments });
});

// GET /api/db/products/:id - Direct DB product record (stock check)
app.get('/api/db/products/:id', (req, res) => {
    const product = db.products.find(p => p.id === parseInt(req.params.id));
    if (!product) {
        return res.status(404).json({ error: 'Not Found' });
    }
    return res.status(200).json({ source: 'database', record: product });
});

// ═══════════════════════════════════════════════════════════════
// HEALTH CHECK
// ═══════════════════════════════════════════════════════════════
app.get('/api/health', (req, res) => {
    return res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        dbStats: {
            users: db.users.length,
            products: db.products.length,
            orders: db.orders.length,
            payments: db.payments.length
        }
    });
});

// ═══════════════════════════════════════════════════════════════
// START SERVER
// ═══════════════════════════════════════════════════════════════
app.listen(PORT, () => {
    console.log(`OMS Mock Server running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
});

module.exports = app;
