import axios, { AxiosError } from 'axios';

describe('Tasks API Integration Tests', () => {
  let ownerToken: string;
  let adminToken: string;
  let viewerToken: string;
  let ownerUserId: string;
  let adminUserId: string;
  let viewerUserId: string;
  let ownerOrgId: string;
  let adminOrgId: string;
  let viewerOrgId: string;

  // Helper function to login and get token
  const login = async (email: string, password: string) => {
    const response = await axios.post('/auth/login', { email, password });
    return {
      token: response.data.access_token,
      userId: response.data.user.id,
      orgId: response.data.user.organizationId,
    };
  };

  // Setup: Login all test users before running tests
  beforeAll(async () => {
    const owner = await login('owner@acme.com', 'password123');
    ownerToken = owner.token;
    ownerUserId = owner.userId;
    ownerOrgId = owner.orgId;

    const admin = await login('admin@acme.com', 'password123');
    adminToken = admin.token;
    adminUserId = admin.userId;
    adminOrgId = admin.orgId;

    const viewer = await login('viewer@acme.com', 'password123');
    viewerToken = viewer.token;
    viewerUserId = viewer.userId;
    viewerOrgId = viewer.orgId;
  });

  describe('POST /tasks - Task Creation', () => {
    it('should allow Owner to create a task', async () => {
      const taskData = {
        title: 'Owner Task',
        description: 'Task created by owner',
        category: 'Work',
        priority: 'high',
      };

      const response = await axios.post('/tasks', taskData, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(201);
      expect(response.data).toMatchObject({
        title: taskData.title,
        description: taskData.description,
        category: taskData.category,
        priority: taskData.priority,
        status: 'todo',
        ownerId: ownerUserId,
        organizationId: ownerOrgId,
      });
      expect(response.data.id).toBeDefined();
      expect(response.data.createdAt).toBeDefined();
    });

    it('should allow Admin to create a task', async () => {
      const taskData = {
        title: 'Admin Task',
        description: 'Task created by admin',
        category: 'Work',
        priority: 'medium',
      };

      const response = await axios.post('/tasks', taskData, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.status).toBe(201);
      expect(response.data).toMatchObject({
        title: taskData.title,
        ownerId: adminUserId,
        organizationId: adminOrgId,
      });
    });

    it('should allow Viewer to create a task', async () => {
      const taskData = {
        title: 'Viewer Task',
        description: 'Task created by viewer',
        category: 'Personal',
        priority: 'low',
      };

      const response = await axios.post('/tasks', taskData, {
        headers: { Authorization: `Bearer ${viewerToken}` },
      });

      expect(response.status).toBe(201);
      expect(response.data).toMatchObject({
        title: taskData.title,
        ownerId: viewerUserId,
        organizationId: viewerOrgId,
      });
    });

    it('should reject task creation without authentication', async () => {
      const taskData = {
        title: 'Unauthorized Task',
        description: 'Should fail',
        category: 'Work',
        priority: 'high',
      };

      try {
        await axios.post('/tasks', taskData);
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(401);
      }
    });

    it('should reject task creation with invalid token', async () => {
      const taskData = {
        title: 'Invalid Token Task',
        description: 'Should fail',
        category: 'Work',
        priority: 'high',
      };

      try {
        await axios.post('/tasks', taskData, {
          headers: { Authorization: 'Bearer invalid-token' },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(401);
      }
    });

    it('should reject task creation with missing required fields', async () => {
      const invalidTaskData = {
        title: 'Missing Description',
        category: 'Work',
        priority: 'high',
      };

      try {
        await axios.post('/tasks', invalidTaskData, {
          headers: { Authorization: `Bearer ${ownerToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should reject task creation with empty title', async () => {
      const invalidTaskData = {
        title: '',
        description: 'Valid description',
        category: 'Work',
        priority: 'high',
      };

      try {
        await axios.post('/tasks', invalidTaskData, {
          headers: { Authorization: `Bearer ${ownerToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });
  });

  describe('GET /tasks - Task Retrieval', () => {
    let ownerTaskId: string;
    let adminTaskId: string;
    let viewerTaskId: string;

    beforeAll(async () => {
      // Create tasks for each user
      const ownerTask = await axios.post(
        '/tasks',
        {
          title: 'Owner Org Task',
          description: 'Task in root org',
          category: 'Work',
          priority: 'high',
        },
        { headers: { Authorization: `Bearer ${ownerToken}` } }
      );
      ownerTaskId = ownerTask.data.id;

      const adminTask = await axios.post(
        '/tasks',
        {
          title: 'Admin Org Task',
          description: 'Task in child org',
          category: 'Work',
          priority: 'medium',
        },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      adminTaskId = adminTask.data.id;

      const viewerTask = await axios.post(
        '/tasks',
        {
          title: 'Viewer Org Task',
          description: 'Task in another child org',
          category: 'Personal',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${viewerToken}` } }
      );
      viewerTaskId = viewerTask.data.id;
    });

    it('should allow Owner to see all tasks in hierarchy', async () => {
      const response = await axios.get('/tasks', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      // Owner should see tasks from all organizations
      const taskIds = response.data.map((task: any) => task.id);
      expect(taskIds).toContain(ownerTaskId);
      expect(taskIds).toContain(adminTaskId);
      expect(taskIds).toContain(viewerTaskId);
    });

    it('should allow Admin to see tasks in own org and children', async () => {
      const response = await axios.get('/tasks', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      // Admin should see only tasks from their org
      const taskIds = response.data.map((task: any) => task.id);
      expect(taskIds).toContain(adminTaskId);
      
      // Admin should NOT see tasks from parent or sibling orgs
      expect(taskIds).not.toContain(ownerTaskId);
      expect(taskIds).not.toContain(viewerTaskId);
    });

    it('should allow Viewer to see only tasks in own org', async () => {
      const response = await axios.get('/tasks', {
        headers: { Authorization: `Bearer ${viewerToken}` },
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      // Viewer should see only tasks from their org
      const taskIds = response.data.map((task: any) => task.id);
      expect(taskIds).toContain(viewerTaskId);
      
      // Viewer should NOT see tasks from other orgs
      expect(taskIds).not.toContain(ownerTaskId);
      expect(taskIds).not.toContain(adminTaskId);
    });

    it('should reject task retrieval without authentication', async () => {
      try {
        await axios.get('/tasks');
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(401);
      }
    });

    it('should filter tasks by status', async () => {
      const response = await axios.get('/tasks?status=todo', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      response.data.forEach((task: any) => {
        expect(task.status).toBe('todo');
      });
    });

    it('should filter tasks by category', async () => {
      const response = await axios.get('/tasks?category=Work', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      response.data.forEach((task: any) => {
        expect(task.category).toBe('Work');
      });
    });

    it('should filter tasks by priority', async () => {
      const response = await axios.get('/tasks?priority=high', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      response.data.forEach((task: any) => {
        expect(task.priority).toBe('high');
      });
    });

    it('should sort tasks by createdAt descending', async () => {
      const response = await axios.get('/tasks?sortBy=createdAt&sortOrder=desc', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      if (response.data.length > 1) {
        for (let i = 0; i < response.data.length - 1; i++) {
          const current = new Date(response.data[i].createdAt);
          const next = new Date(response.data[i + 1].createdAt);
          expect(current.getTime()).toBeGreaterThanOrEqual(next.getTime());
        }
      }
    });

    it('should combine filters and sorting', async () => {
      const response = await axios.get(
        '/tasks?category=Work&priority=high&sortBy=createdAt&sortOrder=desc',
        { headers: { Authorization: `Bearer ${ownerToken}` } }
      );

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      response.data.forEach((task: any) => {
        expect(task.category).toBe('Work');
        expect(task.priority).toBe('high');
      });
    });
  });

  describe('GET /tasks/:id - Single Task Retrieval', () => {
    let ownerTaskId: string;
    let adminTaskId: string;

    beforeAll(async () => {
      const ownerTask = await axios.post(
        '/tasks',
        {
          title: 'Owner Single Task',
          description: 'For single retrieval test',
          category: 'Work',
          priority: 'high',
        },
        { headers: { Authorization: `Bearer ${ownerToken}` } }
      );
      ownerTaskId = ownerTask.data.id;

      const adminTask = await axios.post(
        '/tasks',
        {
          title: 'Admin Single Task',
          description: 'For single retrieval test',
          category: 'Work',
          priority: 'medium',
        },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      adminTaskId = adminTask.data.id;
    });

    it('should allow Owner to retrieve any task', async () => {
      const response = await axios.get(`/tasks/${adminTaskId}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(adminTaskId);
      expect(response.data.title).toBe('Admin Single Task');
    });

    it('should allow user to retrieve task in their org scope', async () => {
      const response = await axios.get(`/tasks/${adminTaskId}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(adminTaskId);
    });

    it('should reject retrieval of task outside org scope', async () => {
      try {
        await axios.get(`/tasks/${ownerTaskId}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(403);
      }
    });

    it('should return 404 for non-existent task', async () => {
      try {
        await axios.get('/tasks/00000000-0000-0000-0000-000000000000', {
          headers: { Authorization: `Bearer ${ownerToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(404);
      }
    });
  });

  describe('PUT /tasks/:id - Task Update', () => {
    let ownerTaskId: string;
    let adminTaskId: string;
    let viewerTaskId: string;

    beforeEach(async () => {
      // Create fresh tasks for each update test
      const ownerTask = await axios.post(
        '/tasks',
        {
          title: 'Owner Update Task',
          description: 'To be updated',
          category: 'Work',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${ownerToken}` } }
      );
      ownerTaskId = ownerTask.data.id;

      const adminTask = await axios.post(
        '/tasks',
        {
          title: 'Admin Update Task',
          description: 'To be updated',
          category: 'Work',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      adminTaskId = adminTask.data.id;

      const viewerTask = await axios.post(
        '/tasks',
        {
          title: 'Viewer Update Task',
          description: 'To be updated',
          category: 'Personal',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${viewerToken}` } }
      );
      viewerTaskId = viewerTask.data.id;
    });

    it('should allow Owner to update any task', async () => {
      const updateData = {
        title: 'Updated by Owner',
        status: 'in-progress',
        priority: 'high',
      };

      const response = await axios.put(`/tasks/${adminTaskId}`, updateData, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);
      expect(response.data.title).toBe(updateData.title);
      expect(response.data.status).toBe(updateData.status);
      expect(response.data.priority).toBe(updateData.priority);
    });

    it('should allow Admin to update task in their org', async () => {
      const updateData = {
        title: 'Updated by Admin',
        status: 'done',
      };

      const response = await axios.put(`/tasks/${adminTaskId}`, updateData, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.status).toBe(200);
      expect(response.data.title).toBe(updateData.title);
      expect(response.data.status).toBe(updateData.status);
    });

    it('should reject Admin updating task outside their org scope', async () => {
      const updateData = {
        title: 'Should fail',
      };

      try {
        await axios.put(`/tasks/${ownerTaskId}`, updateData, {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(403);
      }
    });

    it('should reject Viewer updating task (insufficient permissions)', async () => {
      const updateData = {
        title: 'Should fail',
      };

      try {
        await axios.put(`/tasks/${viewerTaskId}`, updateData, {
          headers: { Authorization: `Bearer ${viewerToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        // Viewer doesn't have update permission
        expect(axiosError.response?.status).toBe(403);
      }
    });

    it('should reject update with empty title', async () => {
      const updateData = {
        title: '',
      };

      try {
        await axios.put(`/tasks/${ownerTaskId}`, updateData, {
          headers: { Authorization: `Bearer ${ownerToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should allow partial updates', async () => {
      const updateData = {
        status: 'in-progress',
      };

      const response = await axios.put(`/tasks/${ownerTaskId}`, updateData, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);
      expect(response.data.status).toBe(updateData.status);
      expect(response.data.title).toBe('Owner Update Task'); // Original title preserved
    });

    it('should return 404 for updating non-existent task', async () => {
      try {
        await axios.put(
          '/tasks/00000000-0000-0000-0000-000000000000',
          { title: 'Should fail' },
          { headers: { Authorization: `Bearer ${ownerToken}` } }
        );
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(404);
      }
    });
  });

  describe('DELETE /tasks/:id - Task Deletion', () => {
    let ownerTaskId: string;
    let adminTaskId: string;
    let viewerTaskId: string;

    beforeEach(async () => {
      // Create fresh tasks for each delete test
      const ownerTask = await axios.post(
        '/tasks',
        {
          title: 'Owner Delete Task',
          description: 'To be deleted',
          category: 'Work',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${ownerToken}` } }
      );
      ownerTaskId = ownerTask.data.id;

      const adminTask = await axios.post(
        '/tasks',
        {
          title: 'Admin Delete Task',
          description: 'To be deleted',
          category: 'Work',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      adminTaskId = adminTask.data.id;

      const viewerTask = await axios.post(
        '/tasks',
        {
          title: 'Viewer Delete Task',
          description: 'To be deleted',
          category: 'Personal',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${viewerToken}` } }
      );
      viewerTaskId = viewerTask.data.id;
    });

    it('should allow Owner to delete any task', async () => {
      const response = await axios.delete(`/tasks/${adminTaskId}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(response.status).toBe(200);

      // Verify task is deleted
      try {
        await axios.get(`/tasks/${adminTaskId}`, {
          headers: { Authorization: `Bearer ${ownerToken}` },
        });
        fail('Task should have been deleted');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(404);
      }
    });

    it('should reject Admin deleting task (insufficient permissions)', async () => {
      try {
        await axios.delete(`/tasks/${adminTaskId}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        // Admin doesn't have delete permission
        expect(axiosError.response?.status).toBe(403);
      }
    });

    it('should reject Viewer deleting task (insufficient permissions)', async () => {
      try {
        await axios.delete(`/tasks/${viewerTaskId}`, {
          headers: { Authorization: `Bearer ${viewerToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(403);
      }
    });

    it('should reject deletion of task outside org scope', async () => {
      try {
        await axios.delete(`/tasks/${viewerTaskId}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(403);
      }
    });

    it('should return 404 for deleting non-existent task', async () => {
      try {
        await axios.delete('/tasks/00000000-0000-0000-0000-000000000000', {
          headers: { Authorization: `Bearer ${ownerToken}` },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(404);
      }
    });

    it('should maintain referential integrity after deletion', async () => {
      // Delete a task
      await axios.delete(`/tasks/${ownerTaskId}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      // Verify the task list doesn't include the deleted task
      const response = await axios.get('/tasks', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      const taskIds = response.data.map((task: any) => task.id);
      expect(taskIds).not.toContain(ownerTaskId);
    });
  });

  describe('Authorization Edge Cases', () => {
    it('should reject requests with malformed Authorization header', async () => {
      try {
        await axios.get('/tasks', {
          headers: { Authorization: 'InvalidFormat' },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(401);
      }
    });

    it('should reject requests with expired token', async () => {
      // This would require a token with very short expiration
      // For now, we test with an invalid token
      try {
        await axios.get('/tasks', {
          headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid' },
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(401);
      }
    });
  });

  describe('Organizational Scope Enforcement', () => {
    it('should enforce organizational boundaries for Admin', async () => {
      // Admin creates a task in their org
      const adminTask = await axios.post(
        '/tasks',
        {
          title: 'Admin Org Boundary Test',
          description: 'Testing org boundaries',
          category: 'Work',
          priority: 'medium',
        },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );

      // Viewer from different org should not see it
      const viewerTasks = await axios.get('/tasks', {
        headers: { Authorization: `Bearer ${viewerToken}` },
      });

      const taskIds = viewerTasks.data.map((task: any) => task.id);
      expect(taskIds).not.toContain(adminTask.data.id);
    });

    it('should enforce organizational boundaries for Viewer', async () => {
      // Viewer creates a task in their org
      const viewerTask = await axios.post(
        '/tasks',
        {
          title: 'Viewer Org Boundary Test',
          description: 'Testing org boundaries',
          category: 'Personal',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${viewerToken}` } }
      );

      // Admin from different org should not see it
      const adminTasks = await axios.get('/tasks', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      const taskIds = adminTasks.data.map((task: any) => task.id);
      expect(taskIds).not.toContain(viewerTask.data.id);
    });

    it('should allow Owner to see tasks across all organizations', async () => {
      // Create tasks in different orgs
      const adminTask = await axios.post(
        '/tasks',
        {
          title: 'Admin Org Task for Owner',
          description: 'Owner should see this',
          category: 'Work',
          priority: 'medium',
        },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );

      const viewerTask = await axios.post(
        '/tasks',
        {
          title: 'Viewer Org Task for Owner',
          description: 'Owner should see this',
          category: 'Personal',
          priority: 'low',
        },
        { headers: { Authorization: `Bearer ${viewerToken}` } }
      );

      // Owner should see both
      const ownerTasks = await axios.get('/tasks', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      const taskIds = ownerTasks.data.map((task: any) => task.id);
      expect(taskIds).toContain(adminTask.data.id);
      expect(taskIds).toContain(viewerTask.data.id);
    });
  });
});
