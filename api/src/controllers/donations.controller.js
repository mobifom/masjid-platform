/**
 * Donations Controller
 * Handles donation pledge registration and management
 */

const { query, queryOne, insert } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');

// NZ Banks list
const NZ_BANKS = {
  anz: 'ANZ',
  asb: 'ASB',
  bnz: 'BNZ',
  westpac: 'Westpac',
  kiwibank: 'Kiwibank',
  tsb: 'TSB',
  sbs: 'SBS Bank',
  cooperative: 'Co-operative Bank',
  heartland: 'Heartland Bank',
  rabobank: 'Rabobank',
};

// Donation periods
const DONATION_PERIODS = {
  daily: 'Daily',
  weekly: 'Weekly',
  biweekly: 'Bi-weekly',
  monthly: 'Monthly',
};

// NSIA Bank details for display
const NSIA_BANK_DETAILS = {
  bank: 'ANZ',
  account_name: 'North Shore Islamic Association',
  account_number: '06-0158-0369878-00',
};

/**
 * Get form options (banks and periods)
 */
async function getFormOptions(req, res) {
  res.json({
    success: true,
    banks: NZ_BANKS,
    periods: DONATION_PERIODS,
    nsia_bank_details: NSIA_BANK_DETAILS,
  });
}

/**
 * Get user's donation pledges
 */
async function getMyDonations(req, res) {
  const user = req.user;

  const donations = await query(
    `SELECT id, bank, account_number, amount, period, status, created, changed
     FROM nsia_donation_pledge
     WHERE uid = ?
     ORDER BY created DESC`,
    [user.uid]
  );

  // Mask account numbers and format response
  const formattedDonations = donations.map(donation => ({
    id: donation.id,
    bank: donation.bank,
    bank_name: NZ_BANKS[donation.bank] || donation.bank,
    account_number_masked: maskAccountNumber(donation.account_number),
    amount: parseFloat(donation.amount),
    period: donation.period,
    period_label: DONATION_PERIODS[donation.period] || donation.period,
    status: donation.status,
    created: donation.created,
    changed: donation.changed,
  }));

  res.json({
    success: true,
    donations: formattedDonations,
    count: formattedDonations.length,
  });
}

/**
 * Register a new donation pledge
 */
async function registerPledge(req, res) {
  const user = req.user;
  const { bank, account_number, amount, period } = req.body;

  // Validation
  if (!bank || !NZ_BANKS[bank]) {
    throw ApiError.badRequest('Please select a valid bank');
  }

  if (!account_number || account_number.length < 10) {
    throw ApiError.badRequest('Please enter a valid account number');
  }

  if (!amount || parseFloat(amount) < 1) {
    throw ApiError.badRequest('Minimum donation amount is $1.00');
  }

  if (!period || !DONATION_PERIODS[period]) {
    throw ApiError.badRequest('Please select a valid donation period');
  }

  const timestamp = Math.floor(Date.now() / 1000);

  // Insert the pledge
  const pledgeId = await insert(
    `INSERT INTO nsia_donation_pledge
     (uid, bank, account_number, amount, period, status, notes, created, changed)
     VALUES (?, ?, ?, ?, ?, 'pending', '', ?, ?)`,
    [
      user.uid,
      bank,
      account_number,
      parseFloat(amount),
      period,
      timestamp,
      timestamp,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Donation pledge registered successfully',
    pledge: {
      id: pledgeId,
      bank: bank,
      bank_name: NZ_BANKS[bank],
      amount: parseFloat(amount),
      period: period,
      period_label: DONATION_PERIODS[period],
      status: 'pending',
    },
    nsia_bank_details: NSIA_BANK_DETAILS,
  });
}

/**
 * Cancel a donation pledge
 */
async function cancelPledge(req, res) {
  const user = req.user;
  const { id } = req.params;

  // Check if pledge exists and belongs to user
  const pledge = await queryOne(
    `SELECT id, uid, status FROM nsia_donation_pledge WHERE id = ?`,
    [id]
  );

  if (!pledge) {
    throw ApiError.notFound('Donation pledge not found');
  }

  if (pledge.uid !== user.uid) {
    throw ApiError.forbidden('You can only cancel your own pledges');
  }

  if (pledge.status === 'cancelled') {
    throw ApiError.badRequest('This pledge is already cancelled');
  }

  const timestamp = Math.floor(Date.now() / 1000);

  await query(
    `UPDATE nsia_donation_pledge
     SET status = 'cancelled', changed = ?
     WHERE id = ?`,
    [timestamp, id]
  );

  res.json({
    success: true,
    message: 'Donation pledge cancelled successfully',
  });
}

/**
 * Helper: Mask account number for display
 */
function maskAccountNumber(accountNumber) {
  if (!accountNumber || accountNumber.length < 4) {
    return '****';
  }
  return '****' + accountNumber.slice(-4);
}

module.exports = {
  getFormOptions,
  getMyDonations,
  registerPledge,
  cancelPledge,
};
