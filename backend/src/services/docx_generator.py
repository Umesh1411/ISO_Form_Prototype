import copy
import json
import os
import sys
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt


# ---------------------------------------------------------------------------
# XML & Run-Style Preservation Helpers
# ---------------------------------------------------------------------------

def get_val(data, *keys, default=''):
    """Fetch first non-None value from dict supporting both snake_case and camelCase."""
    if not isinstance(data, dict):
        return default
    for k in keys:
        if k in data and data[k] is not None:
            return str(data[k])
    return default


def extract_data_and_records(saved_file, records):
    """Normalize input payload whether called with single doc content or record list."""
    rec_list = records if isinstance(records, list) else []
    data = {}
    if len(rec_list) == 1 and isinstance(rec_list[0], dict):
        data.update(rec_list[0])
    if isinstance(saved_file, dict):
        data.update(saved_file)
    if not rec_list and isinstance(data.get('records'), list):
        rec_list = data['records']
    return data, rec_list


def _get_first_rpr(p_elem):
    """Return a deep copy of the first run's rPr (or pPr/rPr) if available."""
    for r in p_elem.findall(qn('w:r')):
        rpr = r.find(qn('w:rPr'))
        if rpr is not None:
            return copy.deepcopy(rpr)
    ppr = p_elem.find(qn('w:pPr'))
    if ppr is not None:
        rpr = ppr.find(qn('w:rPr'))
        if rpr is not None:
            return copy.deepcopy(rpr)
    return None


def _make_rpr(base_rpr=None, bold=None, underline=None, font_name=None, size_pt=None):
    rpr = copy.deepcopy(base_rpr) if base_rpr is not None else OxmlElement('w:rPr')
    if font_name:
        rfonts = rpr.find(qn('w:rFonts'))
        if rfonts is None:
            rfonts = OxmlElement('w:rFonts')
            rpr.insert(0, rfonts)
        rfonts.set(qn('w:ascii'), font_name)
        rfonts.set(qn('w:hAnsi'), font_name)
        rfonts.set(qn('w:cs'), font_name)
    if size_pt is not None:
        val = str(int(size_pt * 2))
        for tag in ('w:sz', 'w:szCs'):
            el = rpr.find(qn(tag))
            if el is None:
                el = OxmlElement(tag)
                rpr.append(el)
            el.set(qn('w:val'), val)
    if bold is True:
        if rpr.find(qn('w:b')) is None:
            rpr.append(OxmlElement('w:b'))
    elif bold is False:
        b = rpr.find(qn('w:b'))
        if b is not None:
            rpr.remove(b)
    if underline is True:
        u = rpr.find(qn('w:u'))
        if u is None:
            u = OxmlElement('w:u')
            rpr.append(u)
        u.set(qn('w:val'), 'single')
    elif underline is False:
        u = rpr.find(qn('w:u'))
        if u is not None:
            rpr.remove(u)
    return rpr


def set_paragraph_runs(p_elem, segments, fallback_font='Times New Roman', fallback_size_pt=None):
    """
    Replace runs inside a <w:p> element while keeping <w:pPr> untouched.
    segments: list of tuples (text, opts_dict) or ('\\t', None) for <w:tab/>.
    """
    base_rpr = _get_first_rpr(p_elem)
    for child in list(p_elem):
        if child.tag != qn('w:pPr'):
            p_elem.remove(child)

    for text, opts in segments:
        r = OxmlElement('w:r')
        opts = opts or {}
        rpr = _make_rpr(
            opts.get('base_rpr', base_rpr),
            bold=opts.get('bold'),
            underline=opts.get('underline'),
            font_name=opts.get('font', fallback_font if base_rpr is None else None),
            size_pt=opts.get('size_pt', fallback_size_pt),
        )
        r.append(rpr)
        if text == '\t':
            r.append(OxmlElement('w:tab'))
        else:
            t = OxmlElement('w:t')
            t.set(qn('xml:space'), 'preserve')
            t.text = str(text)
            r.append(t)
        p_elem.append(r)


def set_cell_text_preserve(cell, text, size_pt=None, bold=None):
    """Set table cell text while preserving original paragraph alignment & run styling."""
    tc = cell._tc
    p_elems = tc.findall(qn('w:p'))
    if not p_elems:
        cell.text = str(text)
        return
    p0 = p_elems[0]
    for extra_p in p_elems[1:]:
        tc.remove(extra_p)
    base_rpr = _get_first_rpr(p0)
    lines = str(text or '').split('\n')
    for idx, line in enumerate(lines):
        if idx == 0:
            p_target = p0
        else:
            p_target = OxmlElement('w:p')
            ppr = p0.find(qn('w:pPr'))
            if ppr is not None:
                p_target.append(copy.deepcopy(ppr))
            tc.append(p_target)
        set_paragraph_runs(
            p_target,
            [(line, {'base_rpr': base_rpr, 'bold': bold, 'size_pt': size_pt})],
            fallback_font='Times New Roman',
            fallback_size_pt=size_pt,
        )


def _find_rpr_matching(p_elem, keyword):
    for r in p_elem.findall(qn('w:r')):
        t = ''.join(el.text or '' for el in r.findall(qn('w:t')))
        if keyword in t:
            rpr = r.find(qn('w:rPr'))
            if rpr is not None:
                return copy.deepcopy(rpr)
    return _get_first_rpr(p_elem)


# ---------------------------------------------------------------------------
# Entry Point & Template Router
# ---------------------------------------------------------------------------

def resolve_base_dir():
    curr = os.path.abspath(__file__)
    for _ in range(6):
        curr = os.path.dirname(curr)
        if os.path.exists(os.path.join(curr, 'Mechanical Maintenance')):
            return curr
    return os.getcwd()


def populate_docx(form_id, saved_file, records, output_path):
    base_dir = resolve_base_dir()
    mech_dir = os.path.join(base_dir, 'Mechanical Maintenance')
    civil_dir = os.path.join(base_dir, 'Incharge, Civil Maintenance Housekeeping')
    elec_dir = os.path.join(base_dir, 'Incharge, Electrical Maintenance')

    routes = {
        # Mechanical (4)
        'ff-553': (os.path.join(mech_dir, 'FF_553_0.docx'), populate_call_form),
        'ff-554': (os.path.join(mech_dir, 'FF_554_0.docx'), populate_ff554),
        'ff-555': (os.path.join(mech_dir, 'FF_555_0.docx'), populate_ff555),
        'ff-556': (os.path.join(mech_dir, 'FF_556_0.docx'), populate_amc_register),
        # Civil (5)
        'ff-401': (os.path.join(civil_dir, 'FF_401_0.docx'), populate_ff401_403),
        'ff-402': (os.path.join(civil_dir, 'FF_402_0.docx'), populate_ff402),
        'ff-403': (os.path.join(civil_dir, 'FF_403_0.docx'), populate_ff401_403),
        'ff-404': (os.path.join(civil_dir, 'FF_404_0.docx'), populate_ff404),
        'ff-405': (os.path.join(civil_dir, 'FF_405_0.docx'), populate_ff405),
        # Electrical (9)
        'ff-551': (os.path.join(elec_dir, 'FF_551__0.docx'), populate_call_form),
        'ff-552': (os.path.join(elec_dir, 'FF_552__0.docx'), populate_ff552),
        'ff-558': (os.path.join(elec_dir, 'FF_558__0.docx'), populate_ff558),
        'ff-560': (os.path.join(elec_dir, 'FF_560__0.docx'), populate_ff560),
        'ff-565': (os.path.join(elec_dir, 'FF_565__0.docx'), populate_ff565),
        'ff-568': (os.path.join(elec_dir, 'FF_568__0.docx'), populate_ff568),
        'ff-569': (os.path.join(elec_dir, 'FF_569__0.docx'), populate_amc_register),
        'ff-570': (os.path.join(elec_dir, 'FF_570__0.docx'), populate_ff570),
        'ff-571': (os.path.join(elec_dir, 'FF_571__0.docx'), populate_ff571),
    }

    if form_id not in routes:
        raise ValueError(f"Unknown form_id: {form_id}")

    template_path, handler = routes[form_id]
    if not os.path.exists(template_path):
        raise FileNotFoundError(f"Template not found: {template_path}")

    handler(template_path, saved_file, records, output_path, form_id=form_id)


# ---------------------------------------------------------------------------
# Form Populators (All 18 Official ISO Forms)
# ---------------------------------------------------------------------------

def populate_call_form(template_path, saved_file, records, output_path, form_id='ff-553'):
    """Populate FF 553 (Mechanical) and FF 551 (Electrical) maintaining exact template layout."""
    data, _ = extract_data_and_records(saved_file, records)
    doc = docx.Document(template_path)
    c0 = doc.tables[0].cell(0, 0)

    mapping = [
        ('Department', 'Department', get_val(data, 'department', 'proposing_department', default='')),
        ('Name', 'Name', get_val(data, 'name', 'contact_person', default='')),
        ('Room No.', 'Room No.', get_val(data, 'room_no', 'roomNo', 'room_number', default='')),
        ('Mobile/', 'Mobile/Extension No.' if form_id == 'ff-553' else 'Mobile/ Extension No.',
         get_val(data, 'ext_mobile', 'extMobile', 'mobile', 'extension_no', default='')),
        ('Email Id', 'Email Id', get_val(data, 'email', 'email_id', default='')),
        ('Description', 'Description', get_val(data, 'problem_description', 'problemDescription', 'description', default='')),
    ]

    for p in c0.paragraphs:
        txt = p.text.strip()
        for prefix, label, val in mapping:
            if txt.startswith(prefix):
                base_rpr = _get_first_rpr(p._p)
                set_paragraph_runs(
                    p._p,
                    [
                        (f"{label} : ", {'base_rpr': base_rpr, 'bold': True}),
                        (val, {'base_rpr': base_rpr, 'bold': False}),
                    ],
                    fallback_font='Times New Roman',
                    fallback_size_pt=12,
                )
                break

    doc.save(output_path)


def _populate_register_rows(doc, records, row_mapper, start_row=1, cell_size_pt=8.5):
    t = doc.tables[0]
    for i, rec in enumerate(records):
        row_idx = start_row + i
        if row_idx >= len(t.rows):
            new_tr = copy.deepcopy(t.rows[start_row]._tr)
            t._tbl.append(new_tr)
        row = t.rows[row_idx]
        vals = row_mapper(i, rec)
        for col_idx, val in enumerate(vals):
            if col_idx < len(row.cells):
                set_cell_text_preserve(row.cells[col_idx], val, size_pt=cell_size_pt)


def populate_ff554(template_path, saved_file, records, output_path, form_id='ff-554'):
    doc = docx.Document(template_path)
    _, rec_list = extract_data_and_records(saved_file, records)
    if len(rec_list) == 1 and isinstance(rec_list[0].get('records'), list):
        rec_list = rec_list[0]['records']

    def mapper(i, rec):
        return [
            get_val(rec, 'sr_no', 'srNo', default=str(i + 1)),
            get_val(rec, 'call_no', 'callNo'),
            get_val(rec, 'name'),
            get_val(rec, 'department', 'dept'),
            get_val(rec, 'room_no', 'roomNo'),
            get_val(rec, 'ext_mobile', 'extMobile', 'ext'),
            get_val(rec, 'problem_description', 'problemDescription', 'problem'),
            get_val(rec, 'call_date', 'callDate'),
            get_val(rec, 'call_time', 'callTime'),
            get_val(rec, 'action_status', 'actionStatus'),
            get_val(rec, 'feedback'),
        ]

    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=8)
    doc.save(output_path)


def populate_ff555(template_path, saved_file, records, output_path, form_id='ff-555'):
    doc = docx.Document(template_path)
    _, rec_list = extract_data_and_records(saved_file, records)
    if len(rec_list) == 1 and isinstance(rec_list[0].get('records'), list):
        rec_list = rec_list[0]['records']

    def mapper(i, rec):
        action_detail = get_val(rec, 'action_detail', 'actionDetail')
        feedback = get_val(rec, 'feedback')
        combined = action_detail
        if feedback:
            combined = f"{action_detail}\nFeedback: {feedback}".strip() if action_detail else feedback
        return [
            get_val(rec, 'sr_no', 'srNo', default=str(i + 1)),
            get_val(rec, 'call_no', 'callNo'),
            get_val(rec, 'name'),
            get_val(rec, 'department', 'dept'),
            get_val(rec, 'room_no', 'roomNo'),
            get_val(rec, 'ext_mobile', 'extMobile', 'ext'),
            get_val(rec, 'problem_description', 'problemDescription', 'problem'),
            get_val(rec, 'call_date', 'callDate'),
            get_val(rec, 'call_time', 'callTime'),
            combined,
        ]

    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=8)
    doc.save(output_path)


def populate_ff552(template_path, saved_file, records, output_path, form_id='ff-552'):
    doc = docx.Document(template_path)
    _, rec_list = extract_data_and_records(saved_file, records)
    if len(rec_list) == 1 and isinstance(rec_list[0].get('records'), list):
        rec_list = rec_list[0]['records']

    def mapper(i, rec):
        return [
            get_val(rec, 'call_no', 'callNo'),
            get_val(rec, 'allotted_to', 'allottedTo'),
            get_val(rec, 'name'),
            get_val(rec, 'department', 'dept'),
            get_val(rec, 'room_no', 'roomNo'),
            get_val(rec, 'ext_mobile', 'extMobile', 'ext'),
            get_val(rec, 'problem_description', 'problemDescription', 'problem'),
            get_val(rec, 'call_date', 'callDate'),
            get_val(rec, 'call_time', 'callTime'),
            get_val(rec, 'action_status', 'actionStatus'),
        ]

    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=8)
    doc.save(output_path)


def populate_amc_register(template_path, saved_file, records, output_path, form_id='ff-556'):
    """Populate FF 556 (Mechanical) & FF 569 (Electrical) AMC Records preserving 15pt FY header."""
    doc = docx.Document(template_path)
    data, rec_list = extract_data_and_records(saved_file, records)
    if len(rec_list) == 1 and isinstance(rec_list[0].get('records'), list):
        rec_list = rec_list[0]['records']

    fy = get_val(data, 'financial_year', 'financialYear', 'period_label', 'periodLabel', default='')
    if not fy and isinstance(saved_file, dict):
        fy = get_val(saved_file, 'period_label', 'periodLabel', 'financial_year', default='2026-2027')
    fy = fy or '2026-2027'

    for p in doc.paragraphs:
        if 'financial year' in p.text.lower():
            base_rpr = _get_first_rpr(p._p)
            set_paragraph_runs(
                p._p,
                [
                    ('Record of Annual Maintenance Contracts made during the financial year -  ', {'base_rpr': base_rpr}),
                    (fy, {'base_rpr': base_rpr, 'bold': True}),
                ],
                fallback_font='Times New Roman',
                fallback_size_pt=15,
            )
            break

    def mapper(i, rec):
        return [
            get_val(rec, 'sr_no', 'srNo', default=str(i + 1)),
            get_val(rec, 'equipment_name', 'equipmentName'),
            get_val(rec, 'amc_party', 'amcParty'),
            get_val(rec, 'amc_amount', 'amcAmount'),
            get_val(rec, 'duration_from_to', 'durationFromTo'),
            get_val(rec, 'payment_mode_cheque_dated', 'paymentModeChequeDated'),
            get_val(rec, 'remarks'),
        ]

    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=8)
    doc.save(output_path)


def populate_ff401_403(template_path, saved_file, records, output_path, form_id='ff-401'):
    """
    Populate FF 401 & FF 403 preserving exact VML textbox runs, tabs, bolding, and single-page fit.
    """
    doc = docx.Document(template_path)
    data, _ = extract_data_and_records(saved_file, records)

    room_val = get_val(data, 'room_lab', 'room_number', 'roomNo', default='')
    room_label = 'Room/ Lab. Number' if form_id == 'ff-401' else 'Room Number'

    # 1. Textbox: Summary of Proposed / Required Work
    for elem in doc._element.iter():
        if elem.tag.endswith('txbxContent'):
            children = list(elem)
            for idx, child in enumerate(children):
                if not child.tag.endswith('p'):
                    continue
                p = docx.text.paragraph.Paragraph(child, doc)
                txt = p.text.strip()

                if 'Proposing Department :' in txt:
                    rpr = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Proposing Department : ', {'base_rpr': rpr, 'bold': False}),
                        (get_val(data, 'proposing_department'), {'base_rpr': rpr, 'bold': False}),
                    ])

                elif 'Contact Person :' in txt:
                    rpr = _get_first_rpr(child)
                    cp = get_val(data, 'contact_person')
                    ext = get_val(data, 'extension_no')
                    set_paragraph_runs(child, [
                        ('Contact Person : ', {'base_rpr': rpr, 'bold': False}),
                        (cp, {'base_rpr': rpr, 'bold': False}),
                        ('      Extension No. : ', {'base_rpr': rpr, 'bold': False}),
                        (ext, {'base_rpr': rpr, 'bold': False}),
                    ])

                elif 'Building -' in txt:
                    rpr_bold = _find_rpr_matching(child, 'Building')
                    rpr_norm = _find_rpr_matching(child, 'Floor')
                    building_line = f"        Building - {get_val(data, 'building')}  ; Floor - {get_val(data, 'floor')} ; {room_label} - {room_val}"
                    set_paragraph_runs(child, [
                        ('        ', {'base_rpr': rpr_norm, 'bold': False}),
                        ('Building', {'base_rpr': rpr_bold, 'bold': True}),
                        (f" - {get_val(data, 'building')}  ", {'base_rpr': rpr_norm, 'bold': False}),
                        (';', {'base_rpr': rpr_bold, 'bold': True}),
                        (' ', {'base_rpr': rpr_norm, 'bold': False}),
                        ('Floor', {'base_rpr': rpr_bold, 'bold': True}),
                        (f" - {get_val(data, 'floor')} ", {'base_rpr': rpr_norm, 'bold': False}),
                        (';', {'base_rpr': rpr_bold, 'bold': True}),
                        (f" {room_label} - ", {'base_rpr': rpr_bold, 'bold': True}),
                        (room_val, {'base_rpr': rpr_norm, 'bold': False}),
                    ])
                    # Prevent bottom textbox clipping when long Building/Room text wraps
                    if len(building_line) > 64 and idx + 1 < len(children):
                        next_el = children[idx + 1]
                        if next_el.tag.endswith('p') and not ''.join(t.text or '' for t in next_el.iter() if t.tag.endswith('t')).strip():
                            next_el.getparent().remove(next_el)

                elif 'Signature of the contact person' in txt:
                    rpr_bold = _find_rpr_matching(child, 'Date')
                    rpr_norm = _find_rpr_matching(child, '/20')
                    date_val = get_val(data, 'date')
                    # Keep signature on the line immediately below so line 11 never wraps!
                    set_paragraph_runs(child, [
                        ('Date :  ', {'base_rpr': rpr_bold, 'bold': True}),
                        (date_val, {'base_rpr': rpr_norm, 'bold': False}),
                        ('\t', {'base_rpr': rpr_bold, 'bold': True}),
                        ('\t', {'base_rpr': rpr_bold, 'bold': True}),
                        ('                       Signature of the contact person', {'base_rpr': rpr_bold, 'bold': True}),
                    ])
                    # Remove extra empty whitespace-only paragraph between signature label and underline in FF 403
                    if idx + 1 < len(children):
                        nxt = children[idx + 1]
                        if nxt.tag.endswith('p'):
                            ntxt = ''.join(t.text or '' for t in nxt.iter() if t.tag.endswith('t'))
                            if not ntxt.strip():
                                nxt.getparent().remove(nxt)

                elif txt.startswith('______') or set(txt) == {'_'}:
                    rpr_norm = _get_first_rpr(child)
                    sig_contact = get_val(data, 'signature_contact')
                    if sig_contact:
                        ppr = child.find(qn('w:pPr'))
                        if ppr is None:
                            ppr = OxmlElement('w:pPr')
                            child.insert(0, ppr)
                        jc = ppr.find(qn('w:jc'))
                        if jc is None:
                            jc = OxmlElement('w:jc')
                            ppr.append(jc)
                        jc.set(qn('w:val'), 'right')
                        set_paragraph_runs(child, [
                            (sig_contact + '      ', {'base_rpr': rpr_norm, 'bold': False}),
                        ])

                elif 'Remarks by H.O.D.' in txt and idx + 1 < len(children):
                    p_next = children[idx + 1]
                    rpr_norm = _find_rpr_matching(child, 'if any')
                    remarks_val = get_val(data, 'remarks_hod')
                    set_paragraph_runs(p_next, [
                        ('  ' + remarks_val, {'base_rpr': rpr_norm, 'bold': False}),
                    ])
                    # Trim up to 2 excess empty spacer lines in FF 401/403 so Date/HOD signature stays inside box
                    trimmed = 0
                    for offset in (2, 3, 4):
                        if idx + offset < len(children) and trimmed < 2:
                            blank = children[idx + offset]
                            if blank.tag.endswith('p') and not ''.join(t.text or '' for t in blank.iter() if t.tag.endswith('t')).strip():
                                blank.getparent().remove(blank)
                                trimmed += 1

                elif 'Signature of Head of Department' in txt:
                    rpr_bold = _find_rpr_matching(child, 'Date')
                    rpr_norm = _find_rpr_matching(child, '/20')
                    sig_hod = get_val(data, 'signature_hod')
                    date_hod = get_val(data, 'date_hod')
                    sig_suffix = f": {sig_hod}" if sig_hod else ""
                    # Keep compact tabs so Date + Signature of Head of Department fit on 1 line
                    set_paragraph_runs(child, [
                        ('Date : ', {'base_rpr': rpr_bold, 'bold': True}),
                        (date_hod, {'base_rpr': rpr_norm, 'bold': False}),
                        ('\t', {'base_rpr': rpr_bold, 'bold': True}),
                        ('Signature of Head of Department ', {'base_rpr': rpr_bold, 'bold': True}),
                        (sig_suffix, {'base_rpr': rpr_norm, 'bold': False}),
                    ])

    # 2. Table 0: For the use of Department of Civil Maintenance (& Housekeeping)
    if len(doc.tables) > 0:
        t0 = doc.tables[0]
        t0_children = list(t0.rows[0].cells[0]._tc)
        for idx, child in enumerate(t0_children):
            if not child.tag.endswith('p'):
                continue
            p = docx.text.paragraph.Paragraph(child, doc)
            txt = p.text.strip()
            if 'Received on :' in txt and 'Inward number :' in txt:
                rpr_norm = _get_first_rpr(child)
                rec_on = get_val(data, 'received_on')
                inw = get_val(data, 'inward_number')
                # Adjust spacer dynamically so Inward number never wraps to line 2
                pad = max(6, 36 - len(rec_on))
                set_paragraph_runs(child, [
                    ('Received on : ', {'base_rpr': rpr_norm, 'bold': False}),
                    (rec_on, {'base_rpr': rpr_norm, 'bold': False}),
                    (' ' * pad + 'Inward number : ', {'base_rpr': rpr_norm, 'bold': False}),
                    (inw, {'base_rpr': rpr_norm, 'bold': False}),
                ])
            elif 'Comments by HOD Civil Maintenance:' in txt and idx + 1 < len(t0_children):
                p_next = t0_children[idx + 1]
                rpr_norm = _get_first_rpr(child)
                set_paragraph_runs(p_next, [
                    ('  ' + get_val(data, 'comments_hod_civil'), {'base_rpr': rpr_norm, 'bold': False}),
                ])
            elif 'Signature of HOD(Civil Maintenance)' in txt:
                rpr_bold = _get_first_rpr(child)
                sig_civ = get_val(data, 'signature_hod_civil')
                ppr = child.find(qn('w:pPr'))
                if ppr is None:
                    ppr = OxmlElement('w:pPr')
                    child.insert(0, ppr)
                jc = ppr.find(qn('w:jc'))
                if jc is None:
                    jc = OxmlElement('w:jc')
                    ppr.append(jc)
                jc.set(qn('w:val'), 'right')
                set_paragraph_runs(child, [
                    ('Signature of HOD(Civil Maintenance)', {'base_rpr': rpr_bold, 'bold': True}),
                    (f" : {sig_civ}" if sig_civ else "", {'base_rpr': rpr_bold, 'bold': False}),
                ])

    # 3. Table 1: Director's Approval
    if len(doc.tables) > 1:
        t1 = doc.tables[1]
        t1_children = list(t1.rows[0].cells[0]._tc)
        for idx, child in enumerate(t1_children):
            if not child.tag.endswith('p'):
                continue
            p = docx.text.paragraph.Paragraph(child, doc)
            txt = p.text.strip()
            if 'Director' in txt and 'Approval' in txt and idx + 1 < len(t1_children):
                p_next = t1_children[idx + 1]
                rpr_norm = _find_rpr_matching(child, 'with comments')
                set_paragraph_runs(p_next, [
                    ('  ' + get_val(data, 'director_approval'), {'base_rpr': rpr_norm, 'bold': False}),
                ])
            elif 'Date:' in txt:
                rpr_bold = _find_rpr_matching(child, 'Date:')
                rpr_norm = _find_rpr_matching(child, '/20')
                set_paragraph_runs(child, [
                    ('Date:   ', {'base_rpr': rpr_bold, 'bold': True}),
                    (get_val(data, 'date_director'), {'base_rpr': rpr_norm, 'bold': False}),
                ])
            elif 'Director' in txt and 'Approval' not in txt:
                rpr_bold = _find_rpr_matching(child, 'Director')
                sig_dir = get_val(data, 'signature_director')
                # Right-align signature cleanly so it never wraps past the right box edge
                ppr = child.find(qn('w:pPr'))
                if ppr is None:
                    ppr = OxmlElement('w:pPr')
                    child.insert(0, ppr)
                jc = ppr.find(qn('w:jc'))
                if jc is None:
                    jc = OxmlElement('w:jc')
                    ppr.append(jc)
                jc.set(qn('w:val'), 'right')
                set_paragraph_runs(child, [
                    ('Director', {'base_rpr': rpr_bold, 'bold': True}),
                    (f" : {sig_dir}" if sig_dir else "  ", {'base_rpr': rpr_bold, 'bold': False}),
                ])

    doc.save(output_path)


def populate_ff402(template_path, saved_file, records, output_path, form_id='ff-402'):
    doc = docx.Document(template_path)
    data, _ = extract_data_and_records(saved_file, records)

    for elem in doc._element.iter():
        if elem.tag.endswith('txbxContent'):
            children = list(elem)
            for idx, child in enumerate(children):
                if not child.tag.endswith('p'):
                    continue
                p = docx.text.paragraph.Paragraph(child, doc)
                txt = p.text.strip()

                if 'Inward Number :' in txt:
                    rpr_bold = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Inward Number : ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'inward_number'), {'base_rpr': rpr_bold, 'bold': False}),
                    ])
                elif 'Department for which work is executed:' in txt:
                    rpr_norm = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Department for which work is executed: ', {'base_rpr': rpr_norm, 'bold': False}),
                        (get_val(data, 'department_executed'), {'base_rpr': rpr_norm, 'bold': False}),
                    ])
                elif 'Building -' in txt:
                    rpr_bold = _find_rpr_matching(child, 'Building')
                    rpr_norm = _find_rpr_matching(child, 'Floor')
                    set_paragraph_runs(child, [
                        ('        ', {'base_rpr': rpr_norm, 'bold': False}),
                        ('Building', {'base_rpr': rpr_bold, 'bold': True}),
                        (f" - {get_val(data, 'building')}  ", {'base_rpr': rpr_norm, 'bold': False}),
                        (';', {'base_rpr': rpr_bold, 'bold': True}),
                        (' ', {'base_rpr': rpr_norm, 'bold': False}),
                        ('Floor', {'base_rpr': rpr_bold, 'bold': True}),
                        (f" - {get_val(data, 'floor')} ", {'base_rpr': rpr_norm, 'bold': False}),
                        (';', {'base_rpr': rpr_bold, 'bold': True}),
                        (' Room/ Lab. Number - ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'room_lab'), {'base_rpr': rpr_norm, 'bold': False}),
                    ])
                elif 'Brief description of' in txt and idx + 1 < len(children):
                    rpr_norm = _get_first_rpr(child)
                    set_paragraph_runs(children[idx + 1], [
                        ('  ' + get_val(data, 'brief_description'), {'base_rpr': rpr_norm, 'bold': False}),
                    ])
                    # Remove up to 5 blank spacer lines inside the 11-line description box so bottom signatures never clip
                    removed = 0
                    for offset in range(2, 10):
                        if idx + offset < len(children) and removed < 5:
                            blank = children[idx + offset]
                            if blank.tag.endswith('p') and not ''.join(t.text or '' for t in blank.iter() if t.tag.endswith('t')).strip():
                                blank.getparent().remove(blank)
                                removed += 1
                elif 'Date of Approval of Work :' in txt:
                    rpr_bold = _find_rpr_matching(child, 'Date of Approval')
                    rpr_norm = _find_rpr_matching(child, '/ 20')
                    set_paragraph_runs(child, [
                        ('Date of Approval of Work : ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'date_approval'), {'base_rpr': rpr_norm, 'bold': False}),
                        ('   , ', {'base_rpr': rpr_norm, 'bold': False}),
                        ('Date of Commencement: ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'date_commencement'), {'base_rpr': rpr_norm, 'bold': False}),
                    ])
                elif 'Date of Completion of work :' in txt:
                    rpr_bold = _find_rpr_matching(child, 'Date of Completion')
                    rpr_norm = _find_rpr_matching(child, '/ 20')
                    set_paragraph_runs(child, [
                        ('Date of Completion of work : ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'date_completion'), {'base_rpr': rpr_norm, 'bold': False}),
                    ])
                elif 'Signature of representative of BRACT :' in txt:
                    rpr_bold = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Signature of representative of BRACT : ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'signature_bract'), {'base_rpr': rpr_bold, 'bold': False}),
                    ])
                elif 'Name of representative of BRACT :' in txt:
                    rpr_bold = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Name of representative of BRACT : ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'name_bract'), {'base_rpr': rpr_bold, 'bold': False}),
                    ])
                elif 'Signature of Work coordinator :' in txt:
                    rpr_bold = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Signature of Work coordinator : ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'signature_coordinator'), {'base_rpr': rpr_bold, 'bold': False}),
                    ])
                elif 'Name of Work coordinator :' in txt:
                    rpr_bold = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Name of Work coordinator : ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'name_coordinator'), {'base_rpr': rpr_bold, 'bold': False}),
                    ])
                elif 'Signature of staff from concerned department:' in txt:
                    rpr_bold = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Signature of staff from concerned department: ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'signature_staff'), {'base_rpr': rpr_bold, 'bold': False}),
                    ])
                elif 'Name of staff from concerned department:' in txt:
                    rpr_bold = _get_first_rpr(child)
                    set_paragraph_runs(child, [
                        ('Name of staff from concerned department: ', {'base_rpr': rpr_bold, 'bold': True}),
                        (get_val(data, 'name_staff'), {'base_rpr': rpr_bold, 'bold': False}),
                    ])

    doc.save(output_path)


def populate_ff404(template_path, saved_file, records, output_path, form_id='ff-404'):
    doc = docx.Document(template_path)
    _, rec_list = extract_data_and_records(saved_file, records)
    if len(rec_list) == 1 and isinstance(rec_list[0].get('records'), list):
        rec_list = rec_list[0]['records']

    def mapper(i, rec):
        return [
            get_val(rec, 'sr_no', 'srNo', default=str(i + 1)),
            get_val(rec, 'name'),
            get_val(rec, 'department'),
            get_val(rec, 'room_no', 'roomNo'),
            get_val(rec, 'civil_work', 'problem_description'),
            get_val(rec, 'requisition_date', 'call_date'),
            get_val(rec, 'action_status', 'actionStatus'),
        ]

    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=8)
    doc.save(output_path)


def populate_ff405(template_path, saved_file, records, output_path, form_id='ff-405'):
    doc = docx.Document(template_path)
    _, rec_list = extract_data_and_records(saved_file, records)
    if len(rec_list) == 1 and isinstance(rec_list[0].get('records'), list):
        rec_list = rec_list[0]['records']

    def mapper(i, rec):
        return [
            get_val(rec, 'sr_no', 'srNo', default=str(i + 1)),
            get_val(rec, 'area'),
            get_val(rec, 'time_1'),
            get_val(rec, 'time_2'),
            get_val(rec, 'time_3'),
        ]

    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=8)
    doc.save(output_path)


def populate_ff558(template_path, saved_file, records, output_path, form_id='ff-558'):
    doc = docx.Document(template_path)
    data, _ = extract_data_and_records(saved_file, records)

    for p in doc.paragraphs:
        txt = p.text.strip()
        if txt.startswith('Sub: Load on UPS'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Sub: Load on UPS', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('Date: ' + get_val(data, 'date'), {'base_rpr': rpr}),
            ])
        elif 'load connected on UPS supply for A.Y.' in txt:
            rpr = _get_first_rpr(p._p)
            ay = get_val(data, 'academic_year', default='2026-27')
            set_paragraph_runs(p._p, [
                (' I am submitting below the load connected on UPS supply for A.Y. ', {'base_rpr': rpr}),
                (ay, {'base_rpr': rpr, 'bold': True}),
            ])
        elif txt.startswith('Name of Department :'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Name of Department : ', {'base_rpr': rpr}),
                (get_val(data, 'department'), {'base_rpr': rpr}),
            ])

    rec_list = data.get('records', []) if isinstance(data.get('records'), list) else []
    def mapper(i, rec):
        return [
            get_val(rec, 'room_no', 'roomNo'),
            get_val(rec, 'computers', 'number_of_computers'),
            get_val(rec, 'printers', 'number_of_printers'),
        ]
    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=10)
    doc.save(output_path)


def populate_ff560(template_path, saved_file, records, output_path, form_id='ff-560'):
    doc = docx.Document(template_path)
    data, _ = extract_data_and_records(saved_file, records)

    for idx, p in enumerate(doc.paragraphs):
        txt = p.text.strip()
        if txt == 'Date:' or txt.startswith('Date:'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [('Date: ' + get_val(data, 'date'), {'base_rpr': rpr})])
        elif txt.startswith('Name of staff in charge:'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Name of staff in charge: ' + get_val(data, 'staff_name'), {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}),
                (' Room No.: ' + get_val(data, 'room_no'), {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}),
                (' Phone Number: ' + get_val(data, 'phone_number'), {'base_rpr': rpr}),
            ])
        elif txt.startswith('Load Describtion') and idx + 1 < len(doc.paragraphs):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(doc.paragraphs[idx + 1]._p, [
                ('  ' + get_val(data, 'load_description'), {'base_rpr': rpr}),
            ])
        elif txt.startswith('Remark From Electrical Maintenance Section'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Remark From Electrical Maintenance Section : ', {'base_rpr': rpr}),
                (get_val(data, 'remarks_electrical'), {'base_rpr': rpr}),
            ])

    doc.save(output_path)


def populate_ff565(template_path, saved_file, records, output_path, form_id='ff-565'):
    doc = docx.Document(template_path)
    data, _ = extract_data_and_records(saved_file, records)

    for idx, p in enumerate(doc.paragraphs):
        txt = p.text.strip()
        if txt.startswith('To,') and 'Date -' in txt:
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('To, ', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('Date - ' + get_val(data, 'requisition_date'), {'base_rpr': rpr}),
            ])
        elif idx == 12 and txt.startswith('Date -'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [('Date - ' + get_val(data, 'approval_date'), {'base_rpr': rpr})])
        elif txt.startswith('---') and idx == 13:
            rpr = _find_rpr_matching(doc.paragraphs[11]._p, 'Generator') if len(doc.paragraphs) > 11 else _get_first_rpr(p._p)
            g = get_val(data, 'signature_generator_incharge')
            h = get_val(data, 'signature_hod_electrical')
            reg = get_val(data, 'signature_registrar')
            if g or h or reg:
                set_paragraph_runs(p._p, [
                    (g, {'base_rpr': rpr, 'size_pt': 11}),
                    ('\t', {'base_rpr': rpr, 'size_pt': 11}),
                    ('\t', {'base_rpr': rpr, 'size_pt': 11}),
                    (h, {'base_rpr': rpr, 'size_pt': 11}),
                    ('\t', {'base_rpr': rpr, 'size_pt': 11}),
                    ('\t', {'base_rpr': rpr, 'size_pt': 11}),
                    (reg, {'base_rpr': rpr, 'size_pt': 11}),
                ])

    rec_list = data.get('records', []) if isinstance(data.get('records'), list) else [data]
    def mapper(i, rec):
        return [
            get_val(rec, 'quantity_demanded'),
            get_val(rec, 'target_date'),
            get_val(rec, 'quantity_received'),
            get_val(rec, 'delivery_date'),
            get_val(rec, 'remarks'),
        ]
    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=10)
    doc.save(output_path)


def populate_ff568(template_path, saved_file, records, output_path, form_id='ff-568'):
    """Populate FF 568 Complete record of DG usage (12x7 transposed table)."""
    doc = docx.Document(template_path)
    data, _ = extract_data_and_records(saved_file, records)

    for p in doc.paragraphs:
        txt = p.text.strip()
        if 'Complete record of DG usage DG wise' in txt and not txt.startswith('Title'):
            rpr_norm = _find_rpr_matching(p._p, 'Complete record')
            rpr_14 = _find_rpr_matching(p._p, 'Generator')
            set_paragraph_runs(p._p, [
                ('Complete record of DG usage DG wise         ', {'base_rpr': rpr_norm}),
                ('\t', {'base_rpr': rpr_norm}),
                ('Generator :     ' + get_val(data, 'generator_rating', default='200 Kva'), {'base_rpr': rpr_14}),
            ])
            break

    t = doc.tables[0]
    entries = data.get('entries', []) if isinstance(data.get('entries'), list) else []
    row_keys = [
        'date', 'operator_on', 'gen_on_timing', 'kwh_on', 'run_hours_on',
        'operator_off', 'gen_off_timing', 'kwh_off', 'run_hours_off', 'reason', 'remark'
    ]
    for col_idx in range(1, min(len(t.columns), 7)):
        entry = entries[col_idx - 1] if col_idx - 1 < len(entries) and isinstance(entries[col_idx - 1], dict) else {}
        for row_idx, key in enumerate(row_keys):
            if row_idx < len(t.rows):
                set_cell_text_preserve(t.rows[row_idx].cells[col_idx], get_val(entry, key), size_pt=9.5)

    doc.save(output_path)


def populate_ff570(template_path, saved_file, records, output_path, form_id='ff-570'):
    doc = docx.Document(template_path)
    _, rec_list = extract_data_and_records(saved_file, records)
    if len(rec_list) == 1 and isinstance(rec_list[0].get('records'), list):
        rec_list = rec_list[0]['records']

    def mapper(i, rec):
        return [
            get_val(rec, 'sr_no', 'srNo', default=str(i + 1)),
            get_val(rec, 'date'),
            get_val(rec, 'liters'),
            get_val(rec, 'dg1'),
            get_val(rec, 'storage_tank'),
            get_val(rec, 'signature'),
        ]

    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=8)
    doc.save(output_path)


def populate_ff571(template_path, saved_file, records, output_path, form_id='ff-571'):
    doc = docx.Document(template_path)
    data, _ = extract_data_and_records(saved_file, records)

    for idx, p in enumerate(doc.paragraphs):
        txt = p.text.strip()
        if txt.startswith('New Wiring Required for the Dept. of'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('New Wiring Required for the Dept. of ', {'base_rpr': rpr}),
                (get_val(data, 'department'), {'base_rpr': rpr, 'bold': True}),
                (' Engg.', {'base_rpr': rpr}),
            ])
        elif txt.startswith('Building -'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Building - ', {'base_rpr': rpr}),
                (get_val(data, 'building'), {'base_rpr': rpr}),
                ('  Room No.- ', {'base_rpr': rpr}),
                (get_val(data, 'room_no'), {'base_rpr': rpr}),
                ('  Date of requisition – ', {'base_rpr': rpr}),
                (get_val(data, 'date_requisition'), {'base_rpr': rpr}),
            ])
        elif txt.startswith('Name of the contact person for the work -'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Name of the contact person for the work - ', {'base_rpr': rpr}),
                (get_val(data, 'contact_person'), {'base_rpr': rpr}),
            ])
        elif txt.startswith('His/Her Intercom -'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('His/Her Intercom - ', {'base_rpr': rpr}),
                (get_val(data, 'intercom'), {'base_rpr': rpr}),
                ('  Mobile - ', {'base_rpr': rpr}),
                (get_val(data, 'mobile'), {'base_rpr': rpr}),
            ])
        elif txt.startswith('Total Expenses of the work :'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Total Expenses of the work : ', {'base_rpr': rpr, 'bold': True}),
                (get_val(data, 'total_expenses'), {'base_rpr': rpr, 'bold': False}),
            ])
        elif txt.startswith('Comments of Electrical Maintenance Incharge'):
            rpr = _get_first_rpr(p._p)
            rec_status = get_val(data, 'recommended_status', default='Recommended / Not Recommended')
            set_paragraph_runs(p._p, [
                ('Comments of Electrical Maintenance Incharge : ', {'base_rpr': rpr}),
                (rec_status, {'base_rpr': rpr, 'bold': True}),
            ])
            if idx + 1 < len(doc.paragraphs):
                set_paragraph_runs(doc.paragraphs[idx + 1]._p, [
                    ('  ' + get_val(data, 'comments_electrical'), {'base_rpr': rpr}),
                ])
        elif idx == 27:
            rpr = _get_first_rpr(doc.paragraphs[26]._p)
            sig_c = get_val(data, 'signature_contact')
            sig_h = get_val(data, 'signature_hod')
            if sig_c or sig_h:
                set_paragraph_runs(p._p, [
                    (sig_c, {'base_rpr': rpr}),
                    ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                    ('                        ' + sig_h, {'base_rpr': rpr}),
                ])
        elif idx == 28 and txt.startswith('Date -'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Date - ' + get_val(data, 'date_contact'), {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('Date - ' + get_val(data, 'date_hod'), {'base_rpr': rpr}),
            ])
        elif txt.startswith('Signature of contact person after'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('Signature of contact person after ', {'base_rpr': rpr}),
            ])
        elif txt.startswith('Completion of work.'):
            rpr = _get_first_rpr(p._p)
            sig_comp = get_val(data, 'signature_completion')
            set_paragraph_runs(p._p, [
                ('Completion of work.', {'base_rpr': rpr}),
                ('\n' + sig_comp if sig_comp else '', {'base_rpr': rpr}),
            ])
        elif txt.startswith('Approval by Director'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('Approval by Director : ' + get_val(data, 'director_approval'), {'base_rpr': rpr}),
            ])
        elif idx == 33 and txt.startswith('Date'):
            rpr = _get_first_rpr(p._p)
            set_paragraph_runs(p._p, [
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}), ('\t', {'base_rpr': rpr}),
                ('Date – ' + get_val(data, 'date_director'), {'base_rpr': rpr}),
            ])

    rec_list = data.get('records', []) if isinstance(data.get('records'), list) else []
    def mapper(i, rec):
        return [
            get_val(rec, 'sr_no', 'srNo', default=str(i + 1)),
            get_val(rec, 'details', 'details_of_work'),
        ]
    _populate_register_rows(doc, rec_list, mapper, cell_size_pt=10)
    doc.save(output_path)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: python docx_generator.py <json_payload_path> <output_path>")
        sys.exit(1)

    json_payload_path = sys.argv[1]
    output_path = sys.argv[2]

    with open(json_payload_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    form_id = data.get('form_id')
    saved_file = data.get('saved_file', {})
    records = data.get('records', [])

    populate_docx(form_id, saved_file, records, output_path)
    print("SUCCESS")
