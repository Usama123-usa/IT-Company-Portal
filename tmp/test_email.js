const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../server/.env') });

async function test() {
    console.log("Testing SMTP with process.env...");
    console.log("Host:", process.env.SMTP_HOST);
    console.log("Port:", process.env.SMTP_PORT);
    console.log("User:", process.env.SMTP_USER);
    console.log("From:", process.env.SMTP_FROM);

    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
        tls: {
            rejectUnauthorized: false
        }
    });

    try {
        await transporter.verify();
        console.log("Connection Success!");
        
        const info = await transporter.sendMail({
            from: process.env.SMTP_FROM,
            to: process.env.SMTP_FROM, // Send to self
            subject: "Diagnostic Test Email",
            text: "This is a test email to verify SMTP configuration.",
            html: "<b>Connection is working!</b>"
        });
        console.log("Email sent successfully:", info.messageId);
    } catch (error) {
        console.error("SMTP TEST FAILED:", error);
    }
}

test();
