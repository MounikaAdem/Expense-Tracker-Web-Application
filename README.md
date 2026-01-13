# Expense Tracker Web Application

A simple and modern expense tracking web application with user authentication, expense management, dashboard, reports, and budget alerts.

## Features

- **User Authentication**: Secure registration and login with JWT tokens
- **Expense Management**: Add, edit, and delete expenses with categories
- **Dashboard**: View monthly totals, category breakdown, and recent expenses
- **Reports**: Monthly expense reports with year filtering
- **Budget Alerts**: Set budgets by category and receive alerts when approaching or exceeding limits

## Tech Stack

- **Backend**: Node.js with Express
- **Frontend**: Vanilla JavaScript, HTML, CSS
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Data Storage**: JSON files (simple file-based storage)

## Installation

1. **Install Node.js** (if not already installed)
   - Download from [nodejs.org](https://nodejs.org/)

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Start the Server**
   ```bash
   npm start
   ```

4. **Open in Browser**
   - Navigate to `http://localhost:3000`

## Project Structure

```
expense-tracker/
├── server.js              # Express backend server
├── package.json           # Node.js dependencies
├── data/                  # JSON data files (auto-created)
│   ├── users.json         # User accounts
│   ├── expenses.json      # Expense records
│   └── budgets.json       # Budget settings
├── public/                # Frontend files
│   ├── index.html         # Main HTML file
│   ├── app.js             # Frontend JavaScript
│   └── styles.css         # Styling
└── README.md              # This file
```

## Usage

### Registration
1. Click "Register" on the login page
2. Enter username, email, and password
3. You'll be automatically logged in after registration

### Adding Expenses
1. Navigate to "Expenses" page
2. Click "Add Expense"
3. Fill in description, amount, category, and date
4. Click "Save"

### Setting Budgets
1. Navigate to "Budgets" page
2. Click "Add Budget"
3. Select category, amount, month, and year
4. Click "Save"

### Viewing Dashboard
- The dashboard shows:
  - Total expenses for selected month/year
  - Number of expenses
  - Category breakdown
  - Recent expenses
  - Budget alerts (if any)

### Reports
- View monthly totals for any year
- Filter by year to see specific period reports

## API Endpoints

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - Login user
- `GET /api/me` - Get current user (requires auth)

### Expenses
- `GET /api/expenses` - Get all expenses (requires auth)
- `POST /api/expenses` - Add expense (requires auth)
- `PUT /api/expenses/:id` - Update expense (requires auth)
- `DELETE /api/expenses/:id` - Delete expense (requires auth)

### Dashboard & Reports
- `GET /api/dashboard?month=&year=` - Get dashboard data (requires auth)
- `GET /api/reports?year=` - Get monthly reports (requires auth)
- `GET /api/alerts?month=&year=` - Get budget alerts (requires auth)

### Budgets
- `GET /api/budgets` - Get all budgets (requires auth)
- `POST /api/budgets` - Set/update budget (requires auth)

## Budget Alerts

The system automatically checks budgets and provides alerts:
- **Warning**: When spending reaches 80% of budget
- **Exceeded**: When spending exceeds 100% of budget

Alerts are shown on the dashboard for the selected month/year.

## Categories

Default expense categories:
- Food
- Transport
- Shopping
- Bills
- Entertainment
- Health
- Other

## Security Notes

- Passwords are hashed using bcryptjs
- JWT tokens are used for authentication
- **Important**: Change the `JWT_SECRET` in `server.js` for production use
- Data is stored in JSON files (consider using a database for production)

## Development

To modify the application:
- Backend logic: Edit `server.js`
- Frontend UI: Edit `public/index.html`, `public/app.js`, `public/styles.css`
- Styling: Modify `public/styles.css`

## Troubleshooting

- **Port already in use**: Change `PORT` in `server.js` (default: 3000)
- **CORS errors**: Ensure server is running and API_BASE in `app.js` matches server URL
- **Data not persisting**: Check that `data/` directory exists and has write permissions

## License

ISC
