-- MySQL Schema for ERP Portal

CREATE DATABASE IF NOT EXISTS erp_portal;
USE erp_portal;

-- Asset Categories
CREATE TABLE IF NOT EXISTS asset_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(255) NOT NULL UNIQUE,
    mongodb_id VARCHAR(24),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Asset Subcategories
CREATE TABLE IF NOT EXISTS asset_subcategories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    subcategory_name VARCHAR(255) NOT NULL,
    category_id INT NOT NULL,
    mongodb_id VARCHAR(24),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES asset_categories(id) ON DELETE CASCADE,
    UNIQUE KEY unique_subcat_per_cat (subcategory_name, category_id)
);

-- Employees
CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    firstName VARCHAR(255) NOT NULL,
    lastName VARCHAR(255) NOT NULL,
    employee_id VARCHAR(255) UNIQUE,
    name VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(255) UNIQUE,
    gender ENUM('Male', 'Female', 'Other', 'Select gender') DEFAULT 'Select gender',
    dateOfBirth DATETIME,
    imageUrl VARCHAR(255),
    department VARCHAR(255) NOT NULL,
    role VARCHAR(255) NOT NULL,
    hireDate DATETIME,
    workLocation ENUM('Remote', 'Office', 'Hybrid') DEFAULT 'Remote',
    bankName VARCHAR(255),
    accountNumber VARCHAR(255),
    iban VARCHAR(255),
    address TEXT,
    city VARCHAR(255),
    zipCode VARCHAR(255),
    country VARCHAR(255),
    baseSalary DECIMAL(15, 2),
    currency VARCHAR(10) DEFAULT 'PKR',
    payFrequency ENUM('Monthly', 'Bi-weekly', 'Weekly') DEFAULT 'Monthly',
    contractStartDate DATETIME,
    contractEndDate DATETIME,
    contractType ENUM('Full-time', 'Part-time', 'Contractor', 'Intern') DEFAULT 'Full-time',
    cnicNumber VARCHAR(255) UNIQUE,
    cnicFile VARCHAR(255),
    contractFile VARCHAR(255),
    portalAccess BOOLEAN DEFAULT TRUE,
    managerPermissions BOOLEAN DEFAULT FALSE,
    status ENUM('Active', 'On Leave', 'Inactive') DEFAULT 'Active',
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Assets
CREATE TABLE IF NOT EXISTS assets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    asset_name VARCHAR(255) NOT NULL,
    category_id INT NOT NULL,
    subcategory_id INT,
    description TEXT,
    purchase_date VARCHAR(10), -- YYYY-MM-DD
    purchase_price DECIMAL(15, 2),
    location VARCHAR(255),
    assigned_to INT,
    notes TEXT,
    mongodb_id VARCHAR(24),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES asset_categories(id),
    FOREIGN KEY (subcategory_id) REFERENCES asset_subcategories(id),
    FOREIGN KEY (assigned_to) REFERENCES employees(id)
);

-- Attendance
CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employeeId INT NOT NULL,
    date DATE NOT NULL,
    status ENUM('Present', 'Absent', 'Leave', 'Half Leave') NOT NULL,
    checkIn VARCHAR(20),
    checkOut VARCHAR(20),
    leaveType VARCHAR(255),
    reason TEXT,
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE,
    UNIQUE KEY unique_attendance_per_day (employeeId, date)
);

-- Clients
CREATE TABLE IF NOT EXISTS clients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clientName VARCHAR(255) NOT NULL,
    companyName VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(255) NOT NULL,
    alternatePhone VARCHAR(255),
    website VARCHAR(255),
    clientType ENUM('Individual', 'Company') DEFAULT 'Company',
    status ENUM('Active', 'Inactive') DEFAULT 'Active',
    country VARCHAR(255),
    state VARCHAR(255),
    city VARCHAR(255),
    postalCode VARCHAR(255),
    fullAddress TEXT,
    currency VARCHAR(10) DEFAULT 'PKR',
    paymentTerms VARCHAR(255) DEFAULT 'Net 30',
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Finance Categories
CREATE TABLE IF NOT EXISTS finance_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    mainType ENUM('Assets', 'Liabilities', 'Equity', 'Revenue', 'Expenses') NOT NULL,
    createdBy VARCHAR(255),
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Finance Subcategories
CREATE TABLE IF NOT EXISTS finance_subcategories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    categoryId INT NOT NULL,
    createdBy VARCHAR(255),
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (categoryId) REFERENCES finance_categories(id) ON DELETE CASCADE
);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoiceNumber VARCHAR(255) NOT NULL UNIQUE,
    clientName VARCHAR(255) NOT NULL,
    clientEmail VARCHAR(255),
    billingAddress TEXT,
    issueDate DATETIME NOT NULL,
    dueDate DATETIME NOT NULL,
    currency VARCHAR(10) DEFAULT 'PKR',
    totalAmount DECIMAL(15, 2) NOT NULL,
    pkrAmount DECIMAL(15, 2) NOT NULL,
    exchangeRate DECIMAL(15, 4) DEFAULT 1.0,
    originalAmount DECIMAL(15, 2),
    taxAmount DECIMAL(15, 2) DEFAULT 0.0,
    status ENUM('Paid', 'Unpaid', 'Partial') DEFAULT 'Unpaid',
    createdBy VARCHAR(255) NOT NULL,
    isScheduled BOOLEAN DEFAULT FALSE,
    scheduledDate DATETIME,
    isRecurring BOOLEAN DEFAULT FALSE,
    recurringInterval VARCHAR(50) DEFAULT 'None',
    recipientEmail VARCHAR(255),
    emailSentStatus ENUM('Pending', 'Sent', 'Failed') DEFAULT 'Pending',
    reminderSentStatus ENUM('Not Applicable', 'Pending', 'Sent', 'Failed') DEFAULT 'Pending',
    lastEmailSentDate DATETIME,
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Invoice Items
CREATE TABLE IF NOT EXISTS invoice_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_id INT NOT NULL,
    description VARCHAR(255),
    qty DECIMAL(10, 2),
    amount DECIMAL(15, 2),
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

-- Finance Transactions
CREATE TABLE IF NOT EXISTS finance_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    amount DECIMAL(15, 2) NOT NULL,
    description TEXT NOT NULL,
    mainType ENUM('Assets', 'Liabilities', 'Equity', 'Revenue', 'Expenses') NOT NULL,
    units INT DEFAULT 1,
    categoryId INT NOT NULL,
    subcategoryId INT NOT NULL,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    invoiceReference VARCHAR(255),
    attachment VARCHAR(255),
    createdBy VARCHAR(255) NOT NULL,
    isScheduled BOOLEAN DEFAULT FALSE,
    scheduledDate DATETIME,
    isRecurring BOOLEAN DEFAULT FALSE,
    recurringInterval VARCHAR(50) DEFAULT 'None',
    recipientEmail VARCHAR(255),
    emailSentStatus ENUM('Pending', 'Sent', 'Failed') DEFAULT 'Pending',
    lastEmailSentDate DATETIME,
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (categoryId) REFERENCES finance_categories(id),
    FOREIGN KEY (subcategoryId) REFERENCES finance_subcategories(id)
);

-- Holidays
CREATE TABLE IF NOT EXISTS holidays (
    id INT AUTO_INCREMENT PRIMARY KEY,
    holiday_name VARCHAR(255) NOT NULL,
    start_date VARCHAR(10) NOT NULL,
    end_date VARCHAR(10) NOT NULL,
    description TEXT,
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Projects
CREATE TABLE IF NOT EXISTS projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    projectTitle VARCHAR(255) NOT NULL,
    priority ENUM('High', 'Medium', 'Low') DEFAULT 'Medium',
    startDate DATETIME,
    endDate DATETIME,
    category VARCHAR(255),
    budget DECIMAL(15, 2),
    projectSource VARCHAR(255),
    description TEXT,
    notes TEXT,
    clientName VARCHAR(255),
    clientEmail VARCHAR(255),
    clientPhone VARCHAR(255),
    clientCompany VARCHAR(255),
    clientCountry VARCHAR(255),
    status VARCHAR(50) DEFAULT 'Active',
    tags TEXT,
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Project Team
CREATE TABLE IF NOT EXISTS project_team (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    employeeId INT NOT NULL,
    task VARCHAR(255),
    assignedDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE
);

-- Project Documentation
CREATE TABLE IF NOT EXISTS project_documentation (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    filename VARCHAR(255),
    url VARCHAR(255),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Settings
CREATE TABLE IF NOT EXISTS settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    companyName VARCHAR(255) DEFAULT 'zeltacode',
    address TEXT,
    phone VARCHAR(255),
    email VARCHAR(255),
    website VARCHAR(255),
    currency VARCHAR(10) DEFAULT 'PKR',
    timezone VARCHAR(100) DEFAULT 'UTC',
    enableEmailNotifications BOOLEAN DEFAULT FALSE,
    notificationRecipients TEXT, -- Store comma-separated or JSON array
    smtpHost VARCHAR(255),
    smtpPort INT,
    smtpUser VARCHAR(255),
    smtpPass VARCHAR(255),
    smtpSecure BOOLEAN DEFAULT FALSE,
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Users
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    roles TEXT, -- Store as JSON string
    mongodb_id VARCHAR(24),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Files (New Table)
CREATE TABLE IF NOT EXISTS files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    filepath VARCHAR(255) NOT NULL,
    mimetype VARCHAR(100),
    size BIGINT,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    mongodb_id VARCHAR(24) -- Optional: if linking from a specific doc's id or similar
);
