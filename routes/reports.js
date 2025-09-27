const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const { body, validationResult } = require('express-validator');
const Report = require('../models/Report');
const User = require('../models/User');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/evidence/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|mp4|avi|mov/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: 'Access denied' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Create new report
router.post('/', authenticateToken, upload.array('evidence', 5), [
  body('title').trim().isLength({ min: 5 }).withMessage('Title must be at least 5 characters'),
  body('description').trim().isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),
  body('category').isIn(['theft', 'assault', 'fraud', 'vandalism', 'domestic_violence', 'traffic_violation', 'drug_related', 'cyber_crime', 'missing_person', 'other']).withMessage('Invalid category'),
  body('location.address').trim().notEmpty().withMessage('Address is required'),
  body('location.city').trim().notEmpty().withMessage('City is required'),
  body('location.district').trim().notEmpty().withMessage('District is required'),
  body('incidentDate').isISO8601().withMessage('Valid incident date required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      description,
      category,
      priority = 'medium',
      location,
      incidentDate,
      isAnonymous = false,
      contactInfo
    } = req.body;

    // Get reporter info
    const reporter = await User.findById(req.user.userId);
    if (!reporter) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Process uploaded files
    const evidence = req.files ? req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      type: file.mimetype,
      size: file.size
    })) : [];

    // Create report
    const report = new Report({
      reporter: req.user.userId,
      title,
      description,
      category,
      priority,
      location: {
        address: location.address,
        coordinates: location.coordinates || {},
        city: location.city,
        district: location.district
      },
      incidentDate: new Date(incidentDate),
      evidence,
      isAnonymous,
      contactInfo: isAnonymous ? contactInfo : {
        email: reporter.email,
        phone: reporter.phone
      }
    });

    await report.save();

    // Emit real-time notification to admin
    const { io } = require('../server');
    if (io) {
      io.to('admin').emit('new-report', {
        id: report._id,
        reportId: report.reportId,
        title: report.title,
        category: report.category,
        priority: report.priority,
        location: report.location,
        createdAt: report.createdAt
      });
    }

    res.status(201).json({
      message: 'Report submitted successfully',
      report: {
        id: report._id,
        reportId: report.reportId,
        title: report.title,
        status: report.status,
        createdAt: report.createdAt
      }
    });
  } catch (error) {
    console.error('Report creation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's reports
router.get('/my-reports', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category } = req.query;
    const filter = { reporter: req.user.userId };
    
    if (status) filter.status = status;
    if (category) filter.category = category;

    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('assignedOfficer', 'name badgeNumber department');

    const total = await Report.countDocuments(filter);

    res.json({
      reports,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single report
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('reporter', 'name email phone')
      .populate('assignedOfficer', 'name badgeNumber department')
      .populate('investigationNotes.addedBy', 'name badgeNumber');

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Check if user can access this report
    if (report.reporter._id.toString() !== req.user.userId && req.user.role === 'citizen') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(report);
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update report status (for police)
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'police' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { status, note } = req.body;
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.status = status;
    
    if (note) {
      report.investigationNotes.push({
        note,
        addedBy: req.user.userId
      });
    }

    await report.save();

    res.json({ message: 'Report status updated', report });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
