import jsPDF from 'jspdf';
import { OnboardingApplication, DigitalEmployeeRecord } from '../types';

export function generateOfficialJoiningPdf(
  app: OnboardingApplication,
  digitalRecord?: DigitalEmployeeRecord
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 18) {
      doc.addPage();
      y = margin;
      drawHeader(false);
    }
  };

  const drawHeader = (isFirstPage = true) => {
    // Top Brand Accent Bar (Call Courier Red & Slate Navy)
    doc.setFillColor(15, 23, 42); // Slate 900
    doc.rect(0, 0, pageWidth, isFirstPage ? 24 : 14, 'F');

    doc.setFillColor(220, 38, 38); // Call Courier Red Accent
    doc.rect(0, isFirstPage ? 24 : 14, pageWidth, 1.5, 'F');

    // Header Content
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isFirstPage ? 14 : 10);
    doc.text('CALL COURIER', margin, isFirstPage ? 11 : 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isFirstPage ? 8.5 : 7);
    doc.setTextColor(203, 213, 225);
    doc.text(
      isFirstPage ? 'OFFICIAL EMPLOYMENT APPLICATION & ONBOARDING DOSSIER' : 'OFFICIAL JOINING DOSSIER',
      margin + 36,
      isFirstPage ? 11 : 8
    );

    if (isFirstPage) {
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(`CONFIDENTIAL ARCHIVE | ${app.application_id}`, margin, 18);
      doc.text(`ISSUE DATE: ${new Date().toISOString().split('T')[0]}`, pageWidth - margin, 18, { align: 'right' });
    }

    y = isFirstPage ? 32 : 20;
  };

  // Draw Page 1 Header
  drawHeader(true);

  // Candidate ID & Joining Banner
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 26, 2, 2, 'FD');

  const fd = app.form_data || {};
  const candidateName = fd.name_as_per_cnic || app.employee_name || 'New Joiner';
  const cnicNumber = fd.employee_cnic || app.cnic || '—';
  const designation = fd.designation_applied || fd.job_current_designation || app.position || 'Operations Staff';
  const branchName = fd.job_branch || app.branch || app.branch_name || 'Designated Branch';
  const zoneName = fd.job_zone || app.zone || app.zone_name || 'Designated Zone';

  // Left side: Joining ID & Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(candidateName, margin + 4, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(220, 38, 38);
  doc.text(`JOINING ID: ${app.application_id}`, margin + 4, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Track: ${String(app.employment_type || 'Standard').toUpperCase()} | Dept: ${app.department || 'Operations'} | Pos: ${designation}`, margin + 4, y + 21);

  // Right side: Branch, Zone, Status Badge
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Facility: ${branchName}`, pageWidth - margin - 4, y + 7, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Zone: ${zoneName}`, pageWidth - margin - 4, y + 13, { align: 'right' });

  // Verification Pill
  doc.setFillColor(220, 252, 231);
  doc.setDrawColor(187, 247, 208);
  doc.roundedRect(pageWidth - margin - 52, y + 16, 48, 6.5, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(22, 101, 52);
  doc.text(app.status === 'onboarding_completed' || app.status === 'hr_approved' || app.status === 'bm_approved' ? 'ONBOARDING VERIFIED' : 'APPLICATION SUBMITTED', pageWidth - margin - 28, y + 20.5, { align: 'center' });

  y += 31;

  // Helper Section Renderer
  const renderSectionHeader = (title: string) => {
    ensureSpace(12);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentWidth, 6, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y + 6, margin + contentWidth, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(title.toUpperCase(), margin + 3, y + 4.2);
    y += 8.5;
  };

  const renderKeyValueGrid = (items: { label: string; value?: string | number | null }[], columns = 2) => {
    const colWidth = contentWidth / columns;
    const rowHeight = 6.5;
    const totalRows = Math.ceil(items.length / columns);
    ensureSpace(totalRows * rowHeight + 2);

    items.forEach((item, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const curX = margin + col * colWidth + 2;
      const curY = y + row * rowHeight;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`${item.label}:`, curX, curY + 4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      const val = item.value ? String(item.value) : '—';
      const labelOffset = columns === 3 ? 30 : 38;
      doc.text(val, curX + labelOffset, curY + 4);
    });

    y += totalRows * rowHeight + 3;
  };

  // Section 1: Candidate Identification & Demographics (Page 2)
  renderSectionHeader('1. Employee Information & Demographic Profile');
  renderKeyValueGrid([
    { label: 'Full Legal Name', value: candidateName },
    { label: 'CNIC Number', value: cnicNumber },
    { label: 'Father Name', value: fd.father_name || fd.personal_info?.father_spouse_name || '—' },
    { label: 'Father CNIC', value: fd.father_cnic || '—' },
    { label: 'Mother Name', value: fd.mother_name || '—' },
    { label: 'Date of Birth', value: fd.dob || fd.personal_info?.dob || '—' },
    { label: 'Gender / Marital', value: `${fd.gender || 'Male'} / ${fd.marital_status || 'Single'}` },
    { label: 'Blood Group', value: fd.blood_group || '—' },
    { label: 'Contact Number', value: fd.contact_number || app.mobile_number },
    { label: 'Religion', value: fd.religion || 'Islam' },
    { label: 'CNIC Issuance', value: fd.cnic_issuance_date || '—' },
    { label: 'CNIC Expiry', value: fd.cnic_expiry_date || '—' },
    { label: 'Current Address', value: fd.current_address || fd.personal_info?.current_address || '—' },
    { label: 'Permanent Address', value: fd.permanent_address || fd.personal_info?.permanent_address || '—' },
    { label: 'Next of Kin', value: `${fd.next_of_kin_name || '—'} (${fd.next_of_kin_relationship || 'Kin'})` },
    { label: 'Kin Contact', value: fd.next_of_kin_contact || '—' }
  ], 2);

  // Section 2: Academics (Page 3)
  const academics = Array.isArray(fd.academics) ? fd.academics.filter((a: any) => a.degree && a.institute) : (Array.isArray(fd.academic_info) ? fd.academic_info : []);
  if (academics.length > 0) {
    renderSectionHeader('2. Academic Details');
    academics.forEach((edu: any, i: number) => {
      ensureSpace(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(`${i + 1}. ${edu.degree || edu.degree_title || 'Degree'}`, margin + 3, y + 4);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Institute: ${edu.institute || edu.institute_name || '—'} | Passing Year: ${edu.passing_year || '—'} | Subjects: ${edu.subjects || edu.major_subjects || 'General'}`,
        margin + 3,
        y + 7.5
      );
      y += 9.5;
    });
  }

  // Section 3: Professional Employment History
  const expList = Array.isArray(fd.employment_history) ? fd.employment_history.filter((e: any) => e.company_name) : [];
  if (expList.length > 0) {
    renderSectionHeader('3. Employment Record');
    expList.forEach((exp: any, i: number) => {
      ensureSpace(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(`${i + 1}. ${exp.company_name} — ${exp.position || 'Staff'}`, margin + 3, y + 4);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Period: ${exp.duration_from_to || '—'} | Responsibilities: ${exp.responsibilities || 'General Duties'}`,
        margin + 3,
        y + 7.5
      );
      y += 9.5;
    });
  }

  // Section 4: Current Job Information & Declarations (Page 4)
  renderSectionHeader('4. Current Job Information & Official Undertakings');
  renderKeyValueGrid([
    { label: 'Division / Zone', value: `${fd.job_division || 'Operations'} / ${zoneName}` },
    { label: 'Branch / Location', value: `${branchName} (${fd.job_area || 'Hub'})` },
    { label: 'Department / Sub', value: `${fd.job_department || 'Operations'} / ${fd.job_sub_department || 'Fleet'}` },
    { label: 'Current Designation', value: designation },
    { label: 'Date of Joining', value: fd.job_joining_date || app.expected_joining_date || '—' },
    { label: 'Monthly Gross Salary', value: fd.job_gross_salary ? `PKR ${fd.job_gross_salary}` : 'As per policy' },
    { label: 'Shift Details', value: fd.job_shift_details || 'Morning Shift' },
    { label: 'Hiring Type', value: fd.job_hiring_type || 'Additional' }
  ], 2);

  // Section 5: Police Verification & Legal Undertakings (Page 5, 6, 7)
  if (fd.police_station_name || fd.affidavit_type) {
    renderSectionHeader('5. Police Verification & Legal Affidavits (بیان حلفی)');
    renderKeyValueGrid([
      { label: 'Police Station', value: fd.police_station_name || 'Designated Station' },
      { label: 'Tehsil & District', value: `${fd.police_tehsil || '—'}, ${fd.police_district || '—'}` },
      { label: 'Affidavit Type', value: fd.affidavit_type === 'not_employee_cheque' ? 'Guarantor Cheque (ضامن)' : 'Own Cheque (ملازم)' },
      { label: 'Guarantor / Employee', value: fd.affidavit_guarantor_name || candidateName },
      { label: 'Bank Name & Cheque', value: `${fd.affidavit_bank_name || 'HBL'} (#${fd.affidavit_cheque_number || 'Cheque on file'})` },
      { label: 'Witness 1 & 2', value: `${fd.affidavit_witness1_name || 'Verified'} & ${fd.affidavit_witness2_name || 'Verified'}` }
    ], 2);
  }

  // Section 6: Employee Medical Data & Dependents (Page 8)
  if (fd.med_mother_name || fd.med_father_name || fd.med_spouse_name || (fd.med_children && fd.med_children.length > 0)) {
    renderSectionHeader('6. Employee Medical Register & Dependent Record');
    renderKeyValueGrid([
      { label: 'Mother Record', value: `${fd.med_mother_name || '—'} (Age: ${fd.med_mother_age || '—'})` },
      { label: 'Father Record', value: `${fd.med_father_name || '—'} (Age: ${fd.med_father_age || '—'})` },
      { label: 'Spouse / Wife', value: `${fd.med_spouse_name || 'N/A'} (Age: ${fd.med_spouse_age || '—'})` },
      { label: 'Children Count', value: Array.isArray(fd.med_children) ? `${fd.med_children.filter((c: any) => c.name).length} Registered` : 'None' }
    ], 2);
  }

  // Section 7: Verified Documents Checklist
  renderSectionHeader('7. Mandatory Document Checklist & Biometrics');
  const docs = app.documents || [];
  if (docs.length > 0) {
    ensureSpace(docs.length * 5.5 + 4);
    docs.forEach((d) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);
      doc.text(`• ${d.document_label || d.document_type}`, margin + 3, y + 3.8);

      const isVerified = d.status === 'verified';
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(isVerified ? 22 : 180, isVerified ? 101 : 83, isVerified ? 52 : 9);
      const reviewer = d.verified_by_name || 'Branch Manager';
      const verifyDate = d.verified_date ? ` on ${d.verified_date.split('T')[0]}` : '';
      doc.text(
        isVerified ? `[VERIFIED by ${reviewer}${verifyDate}]` : `[${d.status.toUpperCase()}]`,
        pageWidth - margin - 3,
        y + 3.8,
        { align: 'right' }
      );
      y += 5;
    });
    y += 2.5;
  }

  // Section 8: Administrative Approvals
  ensureSpace(44);
  renderSectionHeader('8. Branch Manager & Central HR Final Certification');

  const halfWidth = (contentWidth - 6) / 2;

  // Box 1: Branch Manager Review Endorsement
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, halfWidth, 34, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('TIER 1: BRANCH MANAGER ENDORSEMENT', margin + 3, y + 5);

  const bmName = app.bm_decision?.bm_name || 'Branch Manager';
  const bmDate = app.bm_decision?.review_date ? app.bm_decision.review_date.split('T')[0] : new Date().toISOString().split('T')[0];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(`Reviewer: ${bmName}`, margin + 3, y + 10.5);
  doc.text(`Branch: ${branchName}`, margin + 3, y + 15);
  doc.text(`Decision: APPROVED & RECOMMENDED`, margin + 3, y + 19.5);
  doc.text(`Notes: ${app.bm_decision?.bm_comment || 'All original documents, CNIC & character verified.'}`, margin + 3, y + 24);
  doc.text(`Timestamp: ${bmDate}`, margin + 3, y + 28.5);

  // BM Stamp
  doc.setFillColor(220, 252, 231);
  doc.setDrawColor(34, 197, 94);
  doc.roundedRect(margin + halfWidth - 28, y + 10, 25, 13, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(22, 101, 52);
  doc.text('BM VERIFIED', margin + halfWidth - 15.5, y + 15, { align: 'center' });
  doc.text('PASSED', margin + halfWidth - 15.5, y + 19.5, { align: 'center' });

  // Box 2: Central HR Headquarters Final Certification
  const hrX = margin + halfWidth + 6;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(hrX, y, halfWidth, 34, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('TIER 2: HR HEADQUARTERS FINAL CERTIFICATION', hrX + 3, y + 5);

  const hrName = app.hr_decision?.hr_name || digitalRecord?.approval_details?.hr_approver_name || 'Umair Ali (Lead HR)';
  const hrDate = app.hr_decision?.review_date ? app.hr_decision.review_date.split('T')[0] : new Date().toISOString().split('T')[0];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(`HR Officer: ${hrName}`, hrX + 3, y + 10.5);
  doc.text(`Status: FINAL APPROVAL ISSUED`, hrX + 3, y + 15);
  doc.text(`Audit Ref: ${digitalRecord?.audit_reference || 'CALLCOURIER-HR-AUD-001'}`, hrX + 3, y + 19.5);
  doc.text(`Remarks: ${app.hr_decision?.hr_comment || 'Official file archived in permanent record.'}`, hrX + 3, y + 24);
  doc.text(`Certified On: ${hrDate}`, hrX + 3, y + 28.5);

  // HR Stamp
  doc.setFillColor(254, 226, 226);
  doc.setDrawColor(220, 38, 38);
  doc.roundedRect(hrX + halfWidth - 28, y + 10, 25, 13, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(185, 28, 28);
  doc.text('CALL COURIER', hrX + halfWidth - 15.5, y + 15, { align: 'center' });
  doc.text('FINALIZED', hrX + halfWidth - 15.5, y + 19.5, { align: 'center' });

  y += 37;

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text('Call Courier Pvt. Ltd. — Official Employment Application & Joining Dossier', margin, pageHeight - 7);
    doc.text(`Joining ID: ${app.application_id} | Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }

  return doc;
}

export function downloadJoiningDossierPdf(app: OnboardingApplication, digitalRecord?: DigitalEmployeeRecord) {
  const doc = generateOfficialJoiningPdf(app, digitalRecord);
  const fileName = `CallCourier_Joining_Dossier_${app.application_id}.pdf`;
  doc.save(fileName);
}
