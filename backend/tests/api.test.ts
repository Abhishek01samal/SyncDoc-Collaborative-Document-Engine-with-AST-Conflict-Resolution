import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app';
import { DocumentModel } from '../src/models/Document';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await DocumentModel.deleteMany({});
});

describe('SyncDoc API', () => {
  it('health check works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('creates and lists documents', async () => {
    const create = await request(app).post('/api/documents').send({ title: 'Spec' });
    expect(create.status).toBe(201);
    expect(create.body.title).toBe('Spec');
    expect(Array.isArray(create.body.nodes)).toBe(true);

    const list = await request(app).get('/api/documents');
    expect(list.status).toBe(200);
    expect(list.body.length).toBe(1);
  });

  it('updates nodes and exports sanitized html', async () => {
    const create = await request(app).post('/api/documents').send({ title: 'Doc' });
    const id = create.body._id;

    const update = await request(app)
      .put(`/api/documents/${id}`)
      .send({
        nodes: [
          { id: 'h1', type: 'heading', text: 'Title', children: [] },
          { id: 'p1', type: 'paragraph', text: '<img src=x onerror=alert(1)>Hello', children: [] },
        ],
      });
    expect(update.status).toBe(200);
    expect(update.body.nodes[1].text).not.toContain('<img');

    const exp = await request(app).get(`/api/documents/${id}/export/html`);
    expect(exp.status).toBe(200);
    expect(exp.text).toContain('<h1>Doc</h1>');
    expect(exp.text).not.toContain('onerror');
    expect(exp.text).not.toContain('<img');
  });
});
