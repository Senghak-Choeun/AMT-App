const test = require('node:test');
const assert = require('node:assert/strict');

const app = require('../app');
const Person = require('../person.schema');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const originalFindOne = Person.findOne;
const originalSave = Person.prototype.save;
const originalGenSalt = bcrypt.genSalt;
const originalHash = bcrypt.hash;
const originalFindById = Person.findById;
let server;
let url;

async function request(body) {
  const response = await fetch(`${url}/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  url = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => {
  Person.findOne = originalFindOne; Person.findById = originalFindById; Person.prototype.save = originalSave; bcrypt.genSalt = originalGenSalt; bcrypt.hash = originalHash;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});
test.beforeEach(() => { Person.findOne = originalFindOne; Person.findById = originalFindById; Person.prototype.save = originalSave; bcrypt.genSalt = originalGenSalt; bcrypt.hash = originalHash; });

const valid = { name: 'User', emailid: 'user@example.com', pass: 'secret', mobile: '0123456789' };

test('registration validates fields, duplicates, and database failures', async () => {
  assert.equal((await request({})).status, 400);
  Person.findOne = async () => ({ _id: 'existing' });
  assert.deepEqual(await request(valid), { status: 400, body: { message: 'Email already registered. Duplicate accounts are not allowed.' } });
  Person.findOne = async () => { throw new Error('database unavailable'); };
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(await request(valid), {
      status: 500,
      body: { message: 'Unable to register account. Please try again later.' },
    });
  } finally {
    console.error = originalConsoleError;
  }
});

test('registration accepts phone numbers with 9 or 10 digits only', async () => {
  Person.findOne = async () => null;
  bcrypt.genSalt = async () => 'salt';
  bcrypt.hash = async () => 'hashed';
  Person.prototype.save = async function save() {};

  for (const mobile of ['123456789', '0123456789']) {
    assert.equal((await request({ ...valid, mobile })).status, 201);
  }
  for (const mobile of ['12345678', '01234567890', '+85512345678']) {
    assert.equal((await request({ ...valid, mobile })).status, 400);
  }
});

test('registration hashes password, defaults role, and excludes password response', async () => {
  let saved = false;
  Person.findOne = async () => null;
  bcrypt.genSalt = async () => 'salt';
  bcrypt.hash = async (pass, salt) => { assert.equal(pass, 'secret'); assert.equal(salt, 'salt'); return 'hashed'; };
  Person.prototype.save = async function save() { saved = true; };
  const response = await request(valid);
  assert.equal(response.status, 201);
  assert.equal(response.body.message, 'Account registered successfully');
  assert.match(response.body.user._id, /^[a-f0-9]{24}$/);
  assert.deepEqual({ ...response.body.user, _id: undefined }, { _id: undefined, name: 'User', emailid: 'user@example.com', mobile: '0123456789', role: 'user' });
  assert.ok(saved);
});

test('registration profile requires a valid bearer token and returns only partial profile fields', async () => {
  process.env.JWT_SECRET = 'test-secret';
  assert.equal((await fetch(`${url}/me`)).status, 401);
  Person.findById = (id) => ({
    select: async (fields) => {
      assert.equal(id, '507f1f77bcf86cd799439011');
      assert.equal(fields, 'name emailid mobile');
      return { name: 'User', emailid: 'user@example.com', mobile: '0123456789' };
    },
  });
  const token = jwt.sign({ id: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET);
  const response = await fetch(`${url}/me`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { name: 'User', emailid: 'user@example.com', mobile: '0123456789' });
});

test('registration creates admins only for exact admin role', async () => {
  Person.findOne = async () => null;
  Person.prototype.save = async function save() { this._id = 'admin-1'; };
  const response = await request({ ...valid, role: 'admin' });
  assert.equal(response.status, 201);
  assert.equal(response.body.user.role, 'admin');
});

test('registration defaults missing or other roles to user', async () => {
  Person.findOne = async () => null;
  Person.prototype.save = async function save() { this._id = 'user-1'; };
  for (const role of [undefined, 'user', 'Admin', 'manager']) {
    const response = await request({ ...valid, ...(role === undefined ? {} : { role }) });
    assert.equal(response.status, 201);
    assert.equal(response.body.user.role, 'user');
  }
});
