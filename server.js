const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const FormSubmission = require('./models/FormSubmission');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// POST /submit
app.post('/submit', async (req, res) => {
  const { name, email, subject, message } = req.body;

  try {
    // Save to MongoDB
    await FormSubmission.create({ name, email, subject, message });

    // Create transporter using Gmail SMTP
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.MY_EMAIL,
        pass: process.env.MY_EMAIL_PASSWORD, // App password
      },
    });

    // Email to user
    const userMail = {
      from: `"AlwaysUp Bot" <${process.env.MY_EMAIL}>`,
      to: email,
      subject: 'Thank you, Your site will be monitored!',
      text: `Hi ${name},\n\nThanks for contacting us.\n\nSubject: ${subject}\nMessage: ${message}\n\nFrom now on your site will be monitored and will always be up.\n\n– Team`,
    };

    // Email to admin (yourself)
    const adminMail = {
      from: `"Form Bot" <${process.env.MY_EMAIL}>`,
      to: process.env.MY_EMAIL,
      subject: 'New URL Submission for monitoring',
      text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\nMessage: ${message}`,
    };

    await transporter.sendMail(userMail);
    await transporter.sendMail(adminMail);

    res.status(200).send('✅ Submission received and email sent.');
  } catch (err) {
    console.error('❌ Error:', err);
    res.status(500).send('Server error. Please try again later.');
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
