import express from 'express';
import path from 'path';
import cors from 'cors';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

console.log('SERVER.TS STARTING...');

async function startServer() {
  console.log('STARTING SERVER FUNCTION...');
  const app = express();
  const PORT = 3000;

  // Read config safely for ESM
  console.log('READING CONFIG...');
  let firebaseConfig: any;
  try {
    firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf-8'));
    // Explicitly set project ID for Firebase Admin
    process.env.GOOGLE_CLOUD_PROJECT = firebaseConfig.projectId;
    process.env.GCLOUD_PROJECT = firebaseConfig.projectId;
  } catch (err) {
    console.error('FAILED TO READ CONFIG:', err);
    throw err;
  }

  // Initialize Firebase Admin immediately but safely
  console.log('INITIALIZING FIREBASE ADMIN...');
  try {
    if (getApps().length === 0) {
      // Initialize without projectId to use environment defaults, 
      // or with projectId if ADC is not working.
      initializeApp();
      console.log('FIREBASE ADMIN INITIALIZED');
    }
  } catch (err) {
    console.error('FAILED TO INITIALIZE FIREBASE ADMIN:', err);
  }

  // Initialize Firebase Admin (moved to background)
  let db: any;
  let auth: any;
  
  const getDb = () => {
    try {
      if (!db) {
        // Try to get the named database, fallback to default if it fails
        const dbId = firebaseConfig.firestoreDatabaseId;
        if (dbId && dbId !== '(default)') {
          console.log('Attempting to access Firestore Database:', dbId);
          try {
            db = getFirestore(dbId);
          } catch (e) {
            console.warn(`Failed to access named database ${dbId}, falling back to default:`, e);
            db = getFirestore();
          }
        } else {
          db = getFirestore();
        }
      }
      return db;
    } catch (err) {
      console.error('Error getting Firestore instance:', err);
      throw err;
    }
  };
  
  const getAuthClient = () => {
    try {
      if (!auth) auth = getAuth();
      return auth;
    } catch (err) {
      console.error('Error getting Auth instance:', err);
      throw err;
    }
  };

  app.use(cors());
  app.use(express.json());

  // --- API Routes for China Users ---

  // Health check for debugging
  app.get('/api/health', async (req, res) => {
    let firestoreStatus = 'unknown';
    try {
      await getDb().collection('test').limit(1).get();
      firestoreStatus = 'connected';
    } catch (e: any) {
      firestoreStatus = `error: ${e.message}`;
    }
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(), 
      env: process.env.NODE_ENV,
      firestore: firestoreStatus
    });
  });

  // 1. Login with Key (Server-side)
  app.post('/api/auth/login-key', async (req, res) => {
    const { key } = req.body;
    const WHITELIST_KEYS = ['040412', '888888', '666666'];
    const isWhitelistKey = WHITELIST_KEYS.includes(key);

    try {
      let uid: string;
      if (isWhitelistKey) {
        const email = `key_${key}@smartweight.app`;
        try {
          const user = await getAuthClient().getUserByEmail(email);
          uid = user.uid;
        } catch (e) {
          const user = await getAuthClient().createUser({ email, password: `pw_${key}_secure_v1` });
          uid = user.uid;
        }
      } else {
        // Regular key lookup
        const keyDoc = await getDb().collection('access_keys').doc(key).get();
        if (!keyDoc.exists) {
          return res.status(401).json({ error: '无效的访问密钥' });
        }
        const data = keyDoc.data();
        if (data?.status === 'revoked') {
          return res.status(403).json({ error: '该密钥已被撤销' });
        }
        
        if (data?.uid) {
          uid = data.uid;
        } else {
          // Create a new anonymous-style user if not bound
          const user = await getAuthClient().createUser({});
          uid = user.uid;
          await getDb().collection('access_keys').doc(key).update({ uid, updatedAt: new Date().toISOString() });
        }
      }

      // Create a custom token for the client (optional, but good for security)
      // For now, we'll just return the UID to the client to keep it simple
      res.json({ uid });
    } catch (error: any) {
      console.error('Server Login Error:', error);
      res.status(500).json({ error: error.message || '服务器内部错误' });
    }
  });

  // 2. Get User Profile
  app.get('/api/users/:uid', async (req, res) => {
    try {
      const doc = await getDb().collection('users').doc(req.params.uid).get();
      if (!doc.exists) return res.status(404).json({ error: '未找到用户' });
      res.json(doc.data());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 3. Save User Profile
  app.post('/api/users/:uid', async (req, res) => {
    try {
      await getDb().collection('users').doc(req.params.uid).set(req.body, { merge: true });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 4. Weight Logs
  app.get('/api/weightLogs', async (req, res) => {
    const { uid, limit: limitQuery } = req.query;
    const limitVal = parseInt(limitQuery as string) || 30;
    console.log(`Fetching weight logs for UID: ${uid}, limit: ${limitVal}`);
    try {
      const snapshot = await getDb().collection('weightLogs')
        .where('uid', '==', uid)
        .limit(limitVal > 100 ? 100 : limitVal) // Cap at 100 for safety
        .get();
      
      const logs = snapshot.docs.map((d: any) => ({ id: d.id, ...d.data() }));
      logs.sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''));
      
      res.json(logs);
    } catch (error: any) {
      console.error('Error fetching weight logs:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/weightLogs', async (req, res) => {
    try {
      const docRef = await getDb().collection('weightLogs').add(req.body);
      res.json({ id: docRef.id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 5. Food Logs
  app.get('/api/foodLogs', async (req, res) => {
    const { uid, date, limit: limitQuery } = req.query;
    try {
      let query = getDb().collection('foodLogs').where('uid', '==', uid);
      if (date) {
        query = query.where('date', '==', date);
      }
      
      const limitVal = parseInt(limitQuery as string) || 100;
      const snapshot = await query.limit(limitVal > 300 ? 300 : limitVal).get();
      
      const logs = snapshot.docs.map((d: any) => ({ id: d.id, ...d.data() }));
      // Sort by date descending
      logs.sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''));
      
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/foodLogs', async (req, res) => {
    try {
      const docRef = await getDb().collection('foodLogs').add(req.body);
      res.json({ id: docRef.id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 6. Exercise Logs
  app.get('/api/exerciseLogs', async (req, res) => {
    const { uid, date, limit: limitQuery } = req.query;
    try {
      let query = getDb().collection('exerciseLogs').where('uid', '==', uid);
      if (date) {
        query = query.where('date', '==', date);
      }
      
      const limitVal = parseInt(limitQuery as string) || 100;
      const snapshot = await query.limit(limitVal > 300 ? 300 : limitVal).get();
      
      const logs = snapshot.docs.map((d: any) => ({ id: d.id, ...d.data() }));
      // Sort by date descending
      logs.sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''));
      
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/exerciseLogs', async (req, res) => {
    try {
      const docRef = await getDb().collection('exerciseLogs').add(req.body);
      res.json({ id: docRef.id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 7. Delete Log
  app.delete('/api/:collection/:id', async (req, res) => {
    try {
      await getDb().collection(req.params.collection).doc(req.params.id).delete();
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- Vite / Frontend Serving ---

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.join(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    console.log('Starting in Development mode with Vite middleware...');
    try {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
        optimizeDeps: {
          force: false
        }
      });
      app.use(vite.middlewares);
      console.log('VITE MIDDLEWARE LOADED.');
    } catch (viteErr) {
      console.error('VITE SERVER ERROR:', viteErr);
      throw viteErr;
    }
  } else {
    console.log('Starting in Production mode serving static files...');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Error handling middleware
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled Server Error:', err);
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
    console.log('Environment:', process.env.NODE_ENV);
  });
}

startServer().catch(err => {
  console.error('FAILED TO START SERVER:', err);
  process.exit(1);
});
