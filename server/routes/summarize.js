const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");           
const Card = require("../models/Card");                
const Comment = require("../models/Comment");         
const { isBoardMember } = require("../utils/access");  
const { generateSummary } = require("../services/aiSummary"); 

router.post("/cards/:cardId/summarize", auth, async (req, res) => {
  try {
    const card = await Card.findById(req.params.cardId);
    if (!card) return res.status(404).json({ message: "Card not found" });

    // Same access rule as everything else: members only
    if (!(await isBoardMember(req.user.id, card.board))) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const comments = await Comment.find({ card: card._id })
      .sort({ createdAt: 1 }) 
      .populate("author", "name"); 
    if (comments.length === 0) {
      return res.status(400).json({ message: "No comments to summarize" });
    }

    const thread = comments.map((c) => c.author.name + ": " + c.text).join("\n");
    const summary = await generateSummary(thread);
    res.json({ summary });
  } catch (err) {
    console.error(err.message); 
    res.status(502).json({ message: "AI service failed" });
  }
});

module.exports = router;