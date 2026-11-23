const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const Person = require('./person.schema');

const app = express();
app.use(express.json());
app.use(cors());

app.post('/login', async (req, res) => {
  const { emailid, pass, role } = req.body;
  if (!emailid || !pass || !role) return res.status(400).json({ message: 'Please provide emailid, pass, and role' });

  try {
    const person = await Person.findOne({ emailid });
    if (!person) return res.status(400).json({ message: 'Invalid credentials' });
    if (person.role !== role) return res.status(403).json({ message: 'Access denied: Role mismatch' });
    if (!await bcrypt.compare(pass, person.pass)) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: person._id, emailid: person.emailid, role: person.role, name: person.name, mobile: String(person.mobile ?? '') }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.status(200).json({ message: 'Login successful', user: { _id: person._id, name: person.name, emailid: person.emailid, role: person.role }, token });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/change-password', async (req, res) => {
  const authorization = req.headers.authorization;
  const token = authorization && authorization.split(' ')[1];
  const { currentPassword, newPassword } = req.body;

  if (!token) return res.status(401).json({ message: 'Access Denied: Token missing' });
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Please provide current Password and new Password' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const person = await Person.findById(decoded.id);
    if (!person) return res.status(404).json({ message: 'User not found' });
    if (!await bcrypt.compare(currentPassword, person.pass)) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    person.pass = await bcrypt.hash(newPassword, 10);
    await person.save();
    res.status(200).json({ message: 'Password changed successfully' });
  } catch (error) {
    if (error && (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError')) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = app;