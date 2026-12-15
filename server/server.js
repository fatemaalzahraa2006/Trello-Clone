require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const cardRoutes = require('./routes/cardRoutes');
const boardRoutes = require('./routes/boardRoutes');
const commentRoutes = require('./routes/commentRoutes');
const labelRoutes = require('./routes/labelRoutes');
const assigneeRoutes = require('./routes/assigneeRoutes');
const dueDateRoutes = require('./routes/dueDateRoutes');

const app = express();
//list
const listRoutes = require('./routes/listRoutes');

// Middleware
app.use(cors({
    origin: 'http://localhost:5173'
}));

// 4mb so Base64 avatar images fit (default limit is only 100kb)
app.use(express.json({ limit: '4mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/boards', boardRoutes);
app.use('/api/lists', listRoutes);
//list
app.use('/api/boards', listRoutes);
app.use('/api', commentRoutes);
app.use('/api', labelRoutes);
app.use('/api', assigneeRoutes);
app.use('/api', dueDateRoutes);


// Test route
app.get('/', (req, res) => {
    res.send('Trello Clone API is running');
});

// Return JSON (not HTML) for errors such as oversized or malformed bodies
app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Image is too large' });
    }
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Invalid JSON body' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
});

// Start server after connecting to database
const startServer = async () => {
    try {
        await connectDB();

        app.listen(process.env.PORT || 5000, () => {
            console.log(`Server running on port ${process.env.PORT || 5000}`);
        });
    } catch (error) {
        console.error('Server startup failed:', error);
    }
};

startServer();