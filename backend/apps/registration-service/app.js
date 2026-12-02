const express = require('express');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const Person = require('./person.schema');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(cors());

app.post('/register', async (req, res) => {
  const { name, emailid, pass, mobile, role } = req.body;
  if (!name || !emailid || !pass || !mobile) return res.status(400).json({ message: 'Please provide all required fields: name, emailid, pass, mobile' });
  if (!/^0\d{9,10}$/.test(String(mobile))) {
    return res.status(400).json({ message: 'Phone number must contain 10 or 11 digits' });
  }

  try {
    if (await Person.findOne({ emailid })) return res.status(400).json({ message: 'Email already registered. Duplicate accounts are not allowed.' });
    const hashedPassword = await bcrypt.hash(pass, await bcrypt.genSalt(10));
    const newPerson = new Person({ name, emailid, pass: hashedPassword, mobile, role: role === 'admin' ? 'admin' : 'user' });
    await newPerson.save();
    res.status(201).json({ message: 'Account registered successfully', user: { _id: newPerson._id, name: newPerson.name, emailid: newPerson.emailid, mobile: newPerson.mobile, role: newPerson.role } });
  } catch (error) {
    console.error('[Registration] Failed to create account:', error);
    res.status(500).json({ message: 'Unable to register account. Please try again later.' });
  }
});

app.get('/me', async (req, res) => {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return res.status(401).json({ message: 'Access token required' });
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    const person = await Person.findById(claims.id).select('name emailid mobile');
    if (!person) return res.status(404).json({ message: 'User not found' });
    return res.json({ name: person.name, emailid: person.emailid, mobile: String(person.mobile ?? '') });
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
});

module.exports = app;
