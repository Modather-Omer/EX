import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import session from 'express-session';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { dirname } from 'path';



const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname + '/public'));

// Passport & Session
app.use(session({ secret: 'keyboard cat', resave: false, saveUninitialized: false }));
app.use(passport.initialize());
app.use(passport.session());

// View engine setup
app.set('view engine', 'ejs');

// MongoDB connection
const mongoUser = process.env.MONGO_USER;
const mongoPassword = process.env.MONGO_PASSWORD;
const mongoCluster = process.env.MONGO_CLUSTER;
const mongoDbName = process.env.MONGO_DB_NAME || '';

const MONGO_URI = `mongodb+srv://${mongoUser}:${mongoPassword}@${mongoCluster}/${mongoDbName}?retryWrites=true&w=majority`;

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));





// Passport Local Strategy (Async / Promise syntax)
passport.use(new LocalStrategy(async (username, password, done) => {
  try {
    const user = await User.findOne({ username: username });
    if (!user) {
      return done(null, false, { message: 'Incorrect username.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return done(null, false, { message: 'Incorrect password.' });
    }

    return done(null, user);
  } catch (err) {
    return done(err);
  }
}));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});







// Render the initial conversion page
app.get('/convert', (req, res) => {
  res.render('convert', {
    amount: 1,
    from: 'USD',
    to: 'EUR',
    convertedAmount: undefined,
    error: null
  });
});




// Process the form submission
app.post('/convert', async (req, res) => {
  const { amount, from, to } = req.body;
  const apiKey = process.env.EXCHANGE_RATE_API_KEY;

  try {
    const response = await fetch(`https://v6.exchangerate-api.com/v6/${ API_KEY }/latest/${from}`);
    const data = await response.json();

    if (data.result === 'success') {
      const rate = data.conversion_rates[to];
      const convertedAmount = (parseFloat(amount) * rate).toFixed(2);

      res.render('convert', {
        amount,
        from,
        to,
        rate,
        convertedAmount,
        error: null
      });
    } else {
      res.render('convert', {
        amount, from, to, convertedAmount: undefined,
        error: 'Failed to retrieve exchange rates. Check your API key.'
      });
    }
  } catch (err) {
    console.error(err);
    res.render('convert', {
      amount, from, to, convertedAmount: undefined,
      error: 'An error occurred while fetching exchange rates.'
    });
  }
});


























app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});