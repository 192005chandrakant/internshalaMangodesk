const express = require('express');
const Summary = require('../models/Summary');

// Get all summaries
async function getAllSummaries(req, res) {
  try {
    const summaries = await Summary.find()
      .sort({ createdAt: -1 }) // Most recent first
      .select('prompt summary createdAt shared'); // Only select needed fields
      
    res.json(summaries);
  } catch (error) {
    console.error('Error fetching summaries:', error);
    res.status(500).json({ error: 'Failed to fetch summaries' });
  }
}

// Get a single summary by ID
async function getSummaryById(req, res) {
  const { id } = req.params;
  
  try {
    const summary = await Summary.findById(id);
    
    if (!summary) {
      return res.status(404).json({ error: 'Summary not found' });
    }
    
    res.json(summary);
  } catch (error) {
    console.error('Error fetching summary:', error);
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
}

// Delete a summary by ID
async function deleteSummary(req, res) {
  const { id } = req.params;
  
  try {
    const summary = await Summary.findByIdAndDelete(id);
    
    if (!summary) {
      return res.status(404).json({ error: 'Summary not found' });
    }
    
    res.json({ message: 'Summary deleted successfully' });
  } catch (error) {
    console.error('Error deleting summary:', error);
    res.status(500).json({ error: 'Failed to delete summary' });
  }
}

module.exports = {
  getAllSummaries,
  getSummaryById,
  deleteSummary
};
