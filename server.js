require('dotenv').config();
const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

let firebaseInitialized = false;

try {
    let serviceAccount;

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        console.log('Using FIREBASE_SERVICE_ACCOUNT');
    } else {
        serviceAccount = {
            projectId: process.env.FIREBASE_PROJECT_ID,
            privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        };
    }

    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });

    firebaseInitialized = true;
    console.log('Firebase initialized successfully');
} catch (error) {
    console.error('Firebase initialization failed:', error.message);
}


const app = express();
const port = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));
app.use(express.json());

async function getFromFirebase(collection) {
    const snapshot = await admin.firestore().collection(collection).get();
    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
}

async function saveToFirebase(collection, docId, data) {
    await admin.firestore().collection(collection).doc(docId).set(data);
}

async function addToFirebase(collection, data) {
    const docRef = await admin.firestore().collection(collection).add(data);
    return docRef;
}

app.get('/', (req, res) => {
    if (!firebaseInitialized) {
        return res.status(500).json({ error: 'Firebase not initialized' });
    }

    res.type('html').send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>E-Commerce API</title>
            <style>
                body { font-family: system-ui; background: #1a1a1a; color: #fff; padding: 40px; }
                h1 { color: #46d9c8; }
                .endpoint { background: #2a2a2a; padding: 10px 20px; margin: 10px 0; border-radius: 8px; }
                .method { color: #ffb020; font-weight: bold; }
                .path { color: #46d9c8; }
            </style>
        </head>
        <body>
            <h1>E-Commerce API Server</h1>
            <p>Status: ${firebaseInitialized ? 'Connected to Firebase' : 'Firebase connection failed'}</p>
            <p>Available endpoints:</p>
            <div class="endpoint"><span class="method">GET</span> <span class="path">/api/products</span> - Get all products</div>
            <div class="endpoint"><span class="method">GET</span> <span class="path">/api/categories</span> - Get all categories</div>
            <div class="endpoint"><span class="method">POST</span> <span class="path">/api/products</span> - Create product</div>
            <div class="endpoint"><span class="method">PUT</span> <span class="path">/api/products/:id</span> - Update product</div>
            <div class="endpoint"><span class="method">DELETE</span> <span class="path">/api/products/:id</span> - Delete product</div>
        </body>
        </html>
    `);
});

app.get('/api/products', async (req, res) => {
    if (!firebaseInitialized) {
        return res.status(500).json({ error: 'Firebase not initialized' });
    }

    try {
        const products = await getFromFirebase('products');
        res.json(products);
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/categories', async (req, res) => {
    if (!firebaseInitialized) {
        return res.status(500).json({ error: 'Firebase not initialized' });
    }

    try {
        const categories = await getFromFirebase('categories');
        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/products', async (req, res) => {
    if (!firebaseInitialized) {
        return res.status(500).json({ error: 'Firebase not initialized' });
    }

    try {
        const product = req.body;
        await admin.firestore().collection('products').doc(product.id).set(product);
        res.json({ success: true, id: product.id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/products/:id', async (req, res) => {
    if (!firebaseInitialized) {
        return res.status(500).json({ error: 'Firebase not initialized' });
    }

    try {
        const { id } = req.params;
        const product = req.body;
        await admin.firestore().collection('products').doc(id).update(product);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/products/:id', async (req, res) => {
    if (!firebaseInitialized) {
        return res.status(500).json({ error: 'Firebase not initialized' });
    }

    try {
        const { id } = req.params;
        await admin.firestore().collection('products').doc(id).delete();
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
    console.log(`Products: http://localhost:${port}/api/products`);
});