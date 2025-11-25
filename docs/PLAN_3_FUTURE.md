# 📋 PLAN 3: Future Enhancements

**Last Updated:** November 25, 2025  
**Status:** 📋 Planned

---

## 🎯 Priority 1: High (Next After Test Orders)

### 1. Print Invoice Functionality

**Estimated Time:** 2-3 days

- [ ] Design printable invoice template
- [ ] Add print button to invoice modal
- [ ] Implement print preview
- [ ] Add hospital logo & branding
- [ ] Include payment receipt details

### 2. Payment Receipt Generation

**Estimated Time:** 2 days

- [ ] Design receipt template
- [ ] Add receipt generation on payment
- [ ] Store receipt reference in database

### 3. Basic Reporting

**Estimated Time:** 1 week

- [ ] Daily revenue report
- [ ] Monthly revenue report
- [ ] Doctor-wise appointment report
- [ ] Outstanding bills report
- [ ] Export to PDF/Excel

---

## 🎯 Priority 2: Medium

### 4. Analytics Dashboard

**Estimated Time:** 1 week

- [ ] Real-time statistics cards
- [ ] Revenue charts (daily, weekly, monthly)
- [ ] Appointment trends
- [ ] Patient demographics
- [ ] Test completion rates (enabled by PLAN_2)

### 5. Notification System

**Estimated Time:** 1 week

- [ ] SMS notifications (appointment reminders)
- [ ] Email notifications (receipts, reports)
- [ ] In-app notifications

### 6. Backup & Restore

**Estimated Time:** 3-4 days

- [ ] Automated daily backups
- [ ] Manual backup trigger
- [ ] Restore from backup

---

## 🎯 Priority 3: Long-term

### 7. IPD (Inpatient Department)

**Estimated Time:** 2-3 weeks

This is a major module that will include:

- [ ] Bed management
- [ ] Ward management
- [ ] Admission from OPD prescription (links to `needsHospitalization`)
- [ ] Daily rounds tracking
- [ ] Discharge summary
- [ ] IPD billing (separate from OPD)

### 8. Mobile Application

**Estimated Time:** 2-3 months

- [ ] Patient mobile app
- [ ] Doctor mobile app
- [ ] Admin mobile app

### 9. Multi-language Support

**Estimated Time:** 1 week

- [ ] English (default)
- [ ] Bengali
- [ ] Language switcher

---

## 🔧 Technical Debt

### High Priority

- [ ] Add unit tests (Jest + React Testing Library)
- [ ] Add integration tests (Playwright)
- [ ] API documentation generation

### Medium Priority

- [ ] Performance monitoring (Sentry)
- [ ] Code coverage reports
- [ ] Database query optimization

---

**Previous:** See `PLAN_2_TEST_ORDERS.md` for current implementation.
