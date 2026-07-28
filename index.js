const express = require("express");
const bodyParser = require("body-parser");
const dotenv = require("dotenv");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");
const http = require("http");

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = require("socket.io")(server);

const LogInCollection = require("./mongo");

const PORT = process.env.PORT || 3000;

let user = "Log In Karlo";

// ==================== Middleware ====================

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan("dev"));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});

app.use(limiter);

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.use(express.static(path.join(__dirname, "public")));

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "templates"));

// ==================== Routes ====================

app.get("/", (req, res) => {
    res.render("index");
});

app.get("/signup", (req, res) => {
    res.render("signup");
});

app.post("/signup", async (req, res) => {

    try {

        const existingUser = await LogInCollection.findOne({
            name: req.body.name
        });

        if (existingUser) {
            return res.render("errorPage");
        }

        await LogInCollection.create({
            name: req.body.name,
            password: req.body.password
        });

        res.status(201).render("index");

    } catch (err) {

        console.error(err);

        res.status(500).render("errorPage");

    }

});

app.post("/", async (req, res) => {

    try {

        const check = await LogInCollection.findOne({
            name: req.body.name
        });

        if (!check) {

            return res.render("errorPage");

        }

        if (check.password === req.body.password) {

            user = check.name;

            console.log(`${user} logged in`);

            return res.status(200).render("chat");

        }

        res.render("errorPage");

    }

    catch (err) {

        console.error(err);

        res.status(500).render("errorPage");

    }

});

app.get("/chat", (req, res) => {

    res.send(user);

});

// ==================== Socket ====================

io.on("connection", (socket) => {

    console.log("User Connected");

    socket.emit("name", user);

    socket.on("message", (msg) => {

        socket.broadcast.emit("message", msg);

    });

    socket.on("disconnect", () => {

        console.log("User Disconnected");

    });

});

// ==================== Server ====================

server.listen(PORT, () => {

    console.log(`Server running on port ${PORT}`);

});
