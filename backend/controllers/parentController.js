// controllers/parentController.js

const User = require('../models/User');

exports.getLinkedStudent = async (req, res) => {
  try {
    const parent = await User.findById(req.user.id).populate('parentOf', '-password');
    if (!parent || !parent.parentOf) {
      return res.status(404).json({ message: 'Linked student not found' });
    }

    res.status(200).json(parent.parentOf);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching linked student', error: err.message });
  }
};