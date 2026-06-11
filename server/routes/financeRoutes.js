const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');
const invoiceController = require('../controllers/invoiceController');
const { verifyToken } = require('../middlewares/authMiddleware');

// Categories
router.get('/categories', verifyToken, financeController.getCategories);
router.post('/categories', verifyToken, financeController.createCategory);
router.delete('/categories/:id', verifyToken, financeController.deleteCategory);

// Subcategories
router.get('/subcategories', verifyToken, financeController.getSubcategories);
router.post('/subcategories', verifyToken, financeController.createSubcategory);
router.delete('/subcategories/:id', verifyToken, financeController.deleteSubcategory);

// Transactions / Entries
router.get('/transactions', verifyToken, financeController.getTransactions);
router.post('/transactions', verifyToken, financeController.createTransaction);
router.put('/transactions/:id', verifyToken, financeController.updateTransaction);
router.patch('/transactions/:id', verifyToken, financeController.updateTransaction);
router.delete('/transactions/:id', verifyToken, financeController.deleteTransaction);

router.get('/entries', verifyToken, financeController.getTransactions);
router.post('/entries', verifyToken, financeController.createTransaction);
router.patch('/entries/:id', verifyToken, financeController.updateTransaction);
router.delete('/entries/:id', verifyToken, financeController.deleteTransaction);

// Summary, Trends, Hierarchy
router.get('/summary', verifyToken, financeController.getFinanceSummary);
router.get('/trends', verifyToken, financeController.getFinanceTrends);
router.get('/hierarchy', verifyToken, financeController.getFinanceHierarchy);

// Invoices
router.get('/invoices', verifyToken, invoiceController.getAllInvoices);
router.get('/invoices/next-number', verifyToken, invoiceController.getNextInvoiceNumber);
router.post('/invoices', verifyToken, invoiceController.createInvoice);
router.put('/invoices/:id', verifyToken, invoiceController.updateInvoice);
router.patch('/invoices/:id', verifyToken, invoiceController.updateInvoice);
router.delete('/invoices/:id', verifyToken, invoiceController.deleteInvoice);

// Client Alias (matched index.js)
const clientController = require('../controllers/clientController');
router.get('/clients', verifyToken, clientController.getAllClients);
router.post('/clients', verifyToken, clientController.createClient);

module.exports = router;
