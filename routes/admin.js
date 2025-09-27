const express = require('express');
const jwt = require('jsonwebtoken');
const Report = require('../models/Report');
const User = require('../models/User');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware to verify admin/police access
const authenticateAdmin = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: 'Access denied' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'police' && decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Get all reports with filters
router.get('/reports', authenticateAdmin, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      category,
      priority,
      city,
      dateFrom,
      dateTo,
      search
    } = req.query;

    const filter = {};
    
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    if (city) filter['location.city'] = new RegExp(city, 'i');
    
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    if (search) {
      filter.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { reportId: new RegExp(search, 'i') }
      ];
    }

    const reports = await Report.find(filter)
      .populate('reporter', 'name email phone')
      .populate('assignedOfficer', 'name badgeNumber department')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Report.countDocuments(filter);

    // Get statistics
    const stats = await Report.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const categoryStats = await Report.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      reports,
      pagination: {
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      },
      stats: {
        byStatus: stats,
        byCategory: categoryStats
      }
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Assign officer to report
router.patch('/reports/:id/assign', authenticateAdmin, async (req, res) => {
  try {
    const { officerId } = req.body;
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Verify officer exists
    const officer = await User.findById(officerId);
    if (!officer || officer.role !== 'police') {
      return res.status(400).json({ message: 'Invalid officer' });
    }

    report.assignedOfficer = officerId;
    report.status = 'under_investigation';
    
    // Add assignment note
    report.investigationNotes.push({
      note: `Report assigned to Officer ${officer.name} (Badge: ${officer.badgeNumber})`,
      addedBy: req.user.userId
    });

    await report.save();

    res.json({ message: 'Officer assigned successfully', report });
  } catch (error) {
    console.error('Assign officer error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get available police officers
router.get('/officers', authenticateAdmin, async (req, res) => {
  try {
    const officers = await User.find({ 
      role: 'police',
      isActive: true 
    }).select('name badgeNumber department email phone');

    res.json(officers);
  } catch (error) {
    console.error('Get officers error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get dashboard statistics
router.get('/dashboard', authenticateAdmin, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));

    const [
      totalReports,
      pendingReports,
      resolvedReports,
      monthlyReports,
      weeklyReports,
      reportsByCategory,
      reportsByPriority,
      recentReports
    ] = await Promise.all([
      Report.countDocuments(),
      Report.countDocuments({ status: 'pending' }),
      Report.countDocuments({ status: 'resolved' }),
      Report.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Report.countDocuments({ createdAt: { $gte: startOfWeek } }),
      Report.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Report.aggregate([
        { $group: { _id: '$priority', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Report.find()
        .populate('reporter', 'name')
        .populate('assignedOfficer', 'name badgeNumber')
        .sort({ createdAt: -1 })
        .limit(10)
    ]);

    res.json({
      overview: {
        totalReports,
        pendingReports,
        resolvedReports,
        monthlyReports,
        weeklyReports
      },
      charts: {
        byCategory: reportsByCategory,
        byPriority: reportsByPriority
      },
      recentReports
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add investigation note
router.post('/reports/:id/notes', authenticateAdmin, async (req, res) => {
  try {
    const { note } = req.body;
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.investigationNotes.push({
      note,
      addedBy: req.user.userId
    });

    await report.save();

    res.json({ message: 'Note added successfully', report });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
