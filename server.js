const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Data storage files
const USERS_FILE = path.join(__dirname, 'data', 'users.json');
const EXPENSES_FILE = path.join(__dirname, 'data', 'expenses.json');
const BUDGETS_FILE = path.join(__dirname, 'data', 'budgets.json');

// Ensure data directory exists
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}

// Initialize data files if they don't exist
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify([]));
}
if (!fs.existsSync(EXPENSES_FILE)) {
  fs.writeFileSync(EXPENSES_FILE, JSON.stringify([]));
}
if (!fs.existsSync(BUDGETS_FILE)) {
  fs.writeFileSync(BUDGETS_FILE, JSON.stringify([]));
}

// Helper functions
function readData(file) {
  try {
    const data = fs.readFileSync(file, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

function writeData(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Routes

// Register
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const users = readData(USERS_FILE);
    
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: Date.now().toString(),
      username,
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeData(USERS_FILE, users);

    const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET);
    res.json({ token, user: { id: newUser.id, username, email } });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const users = readData(USERS_FILE);
    const user = users.find(u => u.email === email);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET);
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
app.get('/api/me', authenticateToken, (req, res) => {
  const users = readData(USERS_FILE);
  const user = users.find(u => u.id === req.user.id);
  if (user) {
    res.json({ id: user.id, username: user.username, email: user.email });
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

// Get all expenses for user
app.get('/api/expenses', authenticateToken, (req, res) => {
  const expenses = readData(EXPENSES_FILE);
  const userExpenses = expenses.filter(e => e.userId === req.user.id);
  res.json(userExpenses);
});

// Add expense
app.post('/api/expenses', authenticateToken, (req, res) => {
  try {
    const { description, amount, category, date } = req.body;

    if (!description || !amount || !category || !date) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const expenses = readData(EXPENSES_FILE);
    const newExpense = {
      id: Date.now().toString(),
      userId: req.user.id,
      description,
      amount: parseFloat(amount),
      category,
      date,
      createdAt: new Date().toISOString()
    };

    expenses.push(newExpense);
    writeData(EXPENSES_FILE, expenses);
    res.json(newExpense);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add expense' });
  }
});

// Update expense
app.put('/api/expenses/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { description, amount, category, date } = req.body;

    const expenses = readData(EXPENSES_FILE);
    const expenseIndex = expenses.findIndex(e => e.id === id && e.userId === req.user.id);

    if (expenseIndex === -1) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    expenses[expenseIndex] = {
      ...expenses[expenseIndex],
      description: description || expenses[expenseIndex].description,
      amount: amount !== undefined ? parseFloat(amount) : expenses[expenseIndex].amount,
      category: category || expenses[expenseIndex].category,
      date: date || expenses[expenseIndex].date
    };

    writeData(EXPENSES_FILE, expenses);
    res.json(expenses[expenseIndex]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update expense' });
  }
});

// Delete expense
app.delete('/api/expenses/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const expenses = readData(EXPENSES_FILE);
    const filteredExpenses = expenses.filter(e => !(e.id === id && e.userId === req.user.id));

    if (filteredExpenses.length === expenses.length) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    writeData(EXPENSES_FILE, filteredExpenses);
    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete expense' });
  }
});

// Get dashboard data (monthly totals)
app.get('/api/dashboard', authenticateToken, (req, res) => {
  try {
    const { month, year } = req.query;
    const expenses = readData(EXPENSES_FILE);
    const userExpenses = expenses.filter(e => e.userId === req.user.id);

    let filteredExpenses = userExpenses;
    if (month && year) {
      filteredExpenses = userExpenses.filter(e => {
        const expenseDate = new Date(e.date);
        return expenseDate.getMonth() + 1 === parseInt(month) && 
               expenseDate.getFullYear() === parseInt(year);
      });
    }

    const total = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const categoryTotals = {};
    
    filteredExpenses.forEach(e => {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });

    res.json({
      total,
      categoryTotals,
      expenseCount: filteredExpenses.length,
      expenses: filteredExpenses
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Get monthly reports
app.get('/api/reports', authenticateToken, (req, res) => {
  try {
    const { year } = req.query;
    const expenses = readData(EXPENSES_FILE);
    const userExpenses = expenses.filter(e => e.userId === req.user.id);

    let filteredExpenses = userExpenses;
    if (year) {
      filteredExpenses = userExpenses.filter(e => {
        const expenseDate = new Date(e.date);
        return expenseDate.getFullYear() === parseInt(year);
      });
    }

    const monthlyTotals = {};
    filteredExpenses.forEach(e => {
      const expenseDate = new Date(e.date);
      const monthKey = `${expenseDate.getFullYear()}-${String(expenseDate.getMonth() + 1).padStart(2, '0')}`;
      monthlyTotals[monthKey] = (monthlyTotals[monthKey] || 0) + e.amount;
    });

    res.json({ monthlyTotals });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Budget management
app.get('/api/budgets', authenticateToken, (req, res) => {
  const budgets = readData(BUDGETS_FILE);
  const userBudgets = budgets.filter(b => b.userId === req.user.id);
  res.json(userBudgets);
});

app.post('/api/budgets', authenticateToken, (req, res) => {
  try {
    const { category, amount, month, year } = req.body;

    if (!category || !amount || !month || !year) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const budgets = readData(BUDGETS_FILE);
    const existingIndex = budgets.findIndex(
      b => b.userId === req.user.id && 
           b.category === category && 
           b.month === parseInt(month) && 
           b.year === parseInt(year)
    );

    const budgetData = {
      id: existingIndex !== -1 ? budgets[existingIndex].id : Date.now().toString(),
      userId: req.user.id,
      category,
      amount: parseFloat(amount),
      month: parseInt(month),
      year: parseInt(year)
    };

    if (existingIndex !== -1) {
      budgets[existingIndex] = budgetData;
    } else {
      budgets.push(budgetData);
    }

    writeData(BUDGETS_FILE, budgets);
    res.json(budgetData);
  } catch (error) {
    res.status(500).json({ error: 'Failed to save budget' });
  }
});

// Get budget alerts
app.get('/api/alerts', authenticateToken, (req, res) => {
  try {
    const { month, year } = req.query;
    if (!month || !year) {
      return res.status(400).json({ error: 'Month and year are required' });
    }

    const expenses = readData(EXPENSES_FILE);
    const budgets = readData(BUDGETS_FILE);
    
    const userExpenses = expenses.filter(
      e => e.userId === req.user.id &&
           new Date(e.date).getMonth() + 1 === parseInt(month) &&
           new Date(e.date).getFullYear() === parseInt(year)
    );

    const userBudgets = budgets.filter(
      b => b.userId === req.user.id &&
           b.month === parseInt(month) &&
           b.year === parseInt(year)
    );

    const alerts = [];
    const categoryTotals = {};

    userExpenses.forEach(e => {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });

    userBudgets.forEach(budget => {
      const spent = categoryTotals[budget.category] || 0;
      const percentage = (spent / budget.amount) * 100;
      
      if (percentage >= 100) {
        alerts.push({
          category: budget.category,
          budget: budget.amount,
          spent: spent,
          status: 'exceeded',
          message: `Budget exceeded for ${budget.category}!`
        });
      } else if (percentage >= 80) {
        alerts.push({
          category: budget.category,
          budget: budget.amount,
          spent: spent,
          status: 'warning',
          message: `Budget warning: ${budget.category} is at ${percentage.toFixed(1)}%`
        });
      }
    });

    res.json({ alerts });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
