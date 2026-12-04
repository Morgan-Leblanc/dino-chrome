import request from 'supertest';
import app from '../server.js';

export const registerUser = async ({
  accountName = 'testuser',
  username = 'Test User',
  password = 'password123'
} = {}) => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ accountName, username, password });

  if (response.status !== 201) {
    throw new Error(`register failed: ${response.status} ${JSON.stringify(response.body)}`);
  }

  return response.body.data;
};
