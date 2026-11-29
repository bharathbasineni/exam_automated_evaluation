import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { userService } from '../userService.js';
import apiClient from '../api.js';

describe('userService - API Gateway Integration & User Management', () => {
  it('1. getAllUsers queries /api/users with correct filter params and sanitizes response', async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = async (url, config) => {
        assert.equal(url, '/api/users');
        assert.deepEqual(config.params, {
          role: 'STUDENT',
          status: 'ACTIVE',
          search: 'alice'
        });
        return {
          data: [
            {
              id: 101,
              studentId: 'STU-101',
              name: 'Alice Student',
              email: 'alice@gmail.com',
              role: 'STUDENT',
              department: 'Computer Science',
              status: 'ACTIVE',
              createdByUserId: 195,
              createdAt: '2026-10-25T00:00:00'
            }
          ]
        };
      };

      const users = await userService.getAllUsers({
        role: 'STUDENT',
        status: 'ACTIVE',
        search: 'alice'
      });

      assert.equal(users.length, 1);
      assert.equal(users[0].id, 101);
      assert.equal(users[0].studentId, 'STU-101');
      assert.equal(users[0].identifier, 'STU-101');
      assert.equal(users[0].status, 'ACTIVE');
      assert.equal(users[0].createdByUserId, 195);
    } finally {
      apiClient.get = originalGet;
    }
  });

  it('2. getUserById requests specific user by ID and sanitizes details', async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = async (url) => {
        assert.equal(url, '/api/users/195');
        return {
          data: {
            id: 195,
            studentId: 'FAC-001',
            name: 'John Faculty',
            email: 'faculty@gmail.com',
            role: 'FACULTY',
            department: 'Computer Science',
            status: 'ACTIVE'
          }
        };
      };

      const user = await userService.getUserById(195);
      assert.equal(user.id, 195);
      assert.equal(user.name, 'John Faculty');
      assert.equal(user.role, 'FACULTY');
      assert.equal(user.status, 'ACTIVE');
    } finally {
      apiClient.get = originalGet;
    }
  });

  it('3. createUser sends post request to /api/users and returns sanitized record', async () => {
    const originalPost = apiClient.post;
    try {
      const payload = {
        name: 'New Faculty',
        email: 'new.faculty@gmail.com',
        password: 'password123',
        role: 'FACULTY',
        studentId: 'FAC-2024-099',
        department: 'Information Technology',
        status: 'ACTIVE'
      };

      apiClient.post = async (url, data) => {
        assert.equal(url, '/api/users');
        assert.deepEqual(data, payload);
        return {
          data: {
            id: 201,
            studentId: payload.studentId,
            name: payload.name,
            email: payload.email,
            role: payload.role,
            department: payload.department,
            status: 'ACTIVE',
            createdByUserId: 197
          }
        };
      };

      const created = await userService.createUser(payload);
      assert.equal(created.id, 201);
      assert.equal(created.email, 'new.faculty@gmail.com');
      assert.equal(created.role, 'FACULTY');
      assert.equal(created.createdByUserId, 197);
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('4. updateUser sends put request to /api/users/:id', async () => {
    const originalPut = apiClient.put;
    try {
      const updateData = {
        name: 'Alice Updated',
        studentId: 'STU-101-B',
        department: 'Data Science'
      };

      apiClient.put = async (url, data) => {
        assert.equal(url, '/api/users/101');
        assert.deepEqual(data, updateData);
        return {
          data: {
            id: 101,
            name: updateData.name,
            studentId: updateData.studentId,
            department: updateData.department,
            email: 'alice@gmail.com',
            role: 'STUDENT',
            status: 'ACTIVE'
          }
        };
      };

      const updated = await userService.updateUser(101, updateData);
      assert.equal(updated.name, 'Alice Updated');
      assert.equal(updated.studentId, 'STU-101-B');
      assert.equal(updated.department, 'Data Science');
    } finally {
      apiClient.put = originalPut;
    }
  });

  it('5. updateUserStatus sends patch request to /api/users/:id/status', async () => {
    const originalPatch = apiClient.patch;
    try {
      apiClient.patch = async (url, data) => {
        assert.equal(url, '/api/users/101/status');
        assert.deepEqual(data, { status: 'INACTIVE' });
        return {
          data: {
            id: 101,
            name: 'Alice Student',
            email: 'alice@gmail.com',
            role: 'STUDENT',
            status: 'INACTIVE'
          }
        };
      };

      const result = await userService.updateUserStatus(101, 'INACTIVE');
      assert.equal(result.id, 101);
      assert.equal(result.status, 'INACTIVE');
    } finally {
      apiClient.patch = originalPatch;
    }
  });
});
