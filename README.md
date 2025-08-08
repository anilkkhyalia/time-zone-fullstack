# 🌍 World Time Zone & Calendar - Full Stack App

A complete full-stack web application that allows users to track time zones around the world with user authentication, persistent data storage, and real-time updates.

## 🚀 Architecture

```
Frontend (HTML/CSS/JS) ↔ Node.js Express Server ↔ SQLite Database
```

## ✨ Features

### 🔐 **User Authentication**
- User registration and login
- JWT token-based authentication
- Secure password hashing with bcrypt
- Persistent user sessions

### 🕰️ **Time Management**
- Interactive analog clock
- Real-time time updates
- Manual time selection by clicking on clock

### 🌍 **World Map Integration**
- Interactive SVG world map
- 19+ major cities worldwide
- Click to add/remove cities from your selection
- Visual feedback for selected cities

### 📅 **Week Calendar**
- Week-based calendar view with week numbers
- Navigate between weeks
- Select specific dates
- Highlight current day and selected day

### 💾 **Persistent Data**
- User accounts stored in database
- Personal city selections saved per user
- Time and week preferences remembered
- All data synced across devices

### 🎨 **Modern UI/UX**
- Clean, Apple-inspired design
- Responsive layout for all devices
- Smooth animations and transitions
- Real-time visual feedback

## 🛠️ **Technology Stack**

### **Backend**
- **Node.js** - Server runtime
- **Express.js** - Web framework
- **SQLite** - Database
- **JWT** - Authentication tokens
- **bcrypt** - Password hashing
- **CORS** - Cross-origin requests

### **Frontend**
- **HTML5** - Structure
- **CSS3** - Modern styling with Grid/Flexbox
- **Vanilla JavaScript** - ES6+ features
- **Fetch API** - HTTP requests
- **LocalStorage** - Client-side token storage

### **Database Schema**
- `users` - User accounts
- `cities` - Available cities with coordinates
- `user_cities` - User's selected cities (many-to-many)
- `user_preferences` - User settings and preferences

## 🚀 **Getting Started**

### **1. Install Dependencies**
```bash
cd time-zone-fullstack
npm install
```

### **2. Set Up Environment**
Create/modify `.env` file:
```
PORT=3000
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
DATABASE_PATH=./database.sqlite
FRONTEND_URL=http://localhost:3000
```

### **3. Initialize Database**
```bash
npm run setup-db
```

### **4. Start the Server**
```bash
# Development mode (auto-restart on changes)
npm run dev

# OR Production mode
npm start
```

### **5. Open Your App**
Visit: `http://localhost:3000`

## 📡 **API Endpoints**

### **Authentication**
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - User login

### **Cities Management**
- `GET /api/cities` - Get user's selected cities
- `POST /api/cities` - Add city to user's selection
- `DELETE /api/cities/:cityName` - Remove city from selection
- `GET /api/cities/available` - Get all available cities

### **User Preferences**
- `GET /api/preferences` - Get user preferences
- `POST /api/preferences` - Save user preferences

## 🗄️ **Database Structure**

### **Users Table**
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### **Cities Table**
```sql
CREATE TABLE cities (
    city_name VARCHAR(100) PRIMARY KEY,
    timezone VARCHAR(100) NOT NULL,
    coordinates_x INTEGER NOT NULL,
    coordinates_y INTEGER NOT NULL,
    flag VARCHAR(10) NOT NULL,
    country VARCHAR(100) NOT NULL
);
```

### **User Cities (Junction Table)**
```sql
CREATE TABLE user_cities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    city_name VARCHAR(100) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (city_name) REFERENCES cities (city_name)
);
```

## 🔒 **Security Features**

- **Password Hashing**: bcrypt with salt rounds
- **JWT Authentication**: Secure token-based auth
- **Input Validation**: Server-side data validation
- **SQL Injection Prevention**: Parameterized queries
- **CORS Protection**: Configured for security
- **Environment Variables**: Sensitive data protection

## 🎯 **Key Differences from Static Version**

| Feature | Static App | Full-Stack App |
|---------|------------|----------------|
| **Data Storage** | localStorage | SQLite Database |
| **User Accounts** | None | Registration/Login system |
| **Data Persistence** | Device-specific | Cross-device sync |
| **Security** | None | JWT tokens, password hashing |
| **Scalability** | Single user | Multi-user with isolated data |
| **API** | None | RESTful API endpoints |
| **Architecture** | Client-only | Client-Server-Database |

## 🚀 **Deployment Options**

### **Easy Deployment (Recommended for beginners)**
1. **Railway** - `railway login && railway up`
2. **Render** - Connect GitHub repo, auto-deploy
3. **Heroku** - `heroku create && git push heroku main`

### **VPS Deployment**
1. **DigitalOcean** - Full server control
2. **Linode** - Developer-friendly
3. **AWS/Google Cloud** - Enterprise-level

## 🔄 **Development Workflow**

```bash
# 1. Make changes to code
# 2. Test locally
npm run dev

# 3. Reset database (if needed)
rm database.sqlite
npm run setup-db

# 4. Commit changes
git add .
git commit -m "Add new feature"

# 5. Deploy (example with Railway)
railway up
```

## 📈 **Next Enhancement Ideas**

1. **Meeting Scheduler** - Find optimal meeting times across time zones
2. **Weather Integration** - Show weather for each city
3. **Email Notifications** - Meeting reminders
4. **Team Collaboration** - Share time zone selections with others
5. **Mobile App** - React Native version
6. **Dark Mode** - Theme switching
7. **Export/Import** - Backup user data

## 🎓 **Learning Outcomes**

By building this full-stack app, you've learned:

- **Server-side development** with Node.js and Express
- **Database design** and SQL operations
- **REST API** creation and consumption
- **User authentication** and security
- **Frontend-backend communication**
- **Environment configuration**
- **Error handling** and validation
- **Production deployment** concepts

Congratulations! You've successfully built a complete full-stack web application! 🎉