const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth"); // ADAPT: M1's auth middleware (sets req.user)
const Board = require("../models/Board");   // ADAPT: M2's model
const Card = require("../models/Card");     // ADAPT: M4's model

router.get("/search", auth, async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) return res.json({ boards: [], cards: [] });

    // Escape regex symbols so user input is treated as plain text
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(safe, "i"); // case-insensitive "contains"

    // 1) Which boards may this user see?  ADAPT: field is "members" if M2 stores an array of user ids on the board.
    //    If M2 used a separate board_members collection, query that to get the board ids instead.
    const myBoards = await Board.find({ members: req.user.id }).select("title background");
    const myBoardIds = myBoards.map((b) => b._id);

    // 2) Boards whose title matches
    const boards = myBoards.filter((b) => regex.test(b.title)).slice(0, 10);

    // 3) Cards in those boards only.  ADAPT: "board" is the field that stores a card's board.
    const cards = await Card.find({ board: { $in: myBoardIds }, title: regex })
      .limit(20)
      .select("title board list");

    res.json({ boards, cards });
  } catch (err) {
    res.status(500).json({ message: "Search failed" });
  }
});

module.exports = router;


