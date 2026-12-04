import type { ServerCaseDefinition } from './types';

/**
 * Canonical Phase 0 Case Dossier (Rev. 3 — Approved & Locked):
 * Case #01: THE 9:17 CASE (case-01-917)
 *
 * SERVER-ONLY MODULE: Must never be imported by src/client/ or src/shared/.
 */
export const CASE_01_917: ServerCaseDefinition = {
  metadata: {
    id: 'case-01-917',
    caseNumber: '#01',
    title: 'THE 9:17 CASE',
    date: 'Friday, November 13, 2026',
    incidentTime: '9:17 PM (21:17:04)',
    location: 'Cleanroom Lab 4 (3rd Floor), Wing B — Meridian Research Institute',
    missingAsset:
      'Aegis-7 Solid-State Micro-Cell — a palm-sized, cryogenically stabilized (-18°C) experimental energy prototype (380g, metallic casing), valued at $4.2M, stored inside Vault Unit B.',
    totalEvidenceCount: 6,
    totalContradictionCount: 3,
    maxHints: 3,
  },
  incidentSummary: [
    'At 9:17:04 PM, Vault Unit B’s internal weight-sensor plinth in 3rd-floor Cleanroom Lab 4 registered a sudden drop from 380g to 0g, firing a silent Priority-1 containment alert to the 1st-floor Security Console.',
    'Because no audible hallway siren sounded, Security Guard James Mercer spotted the silent console alert moments later and triggered a complete Wing B exterior lockdown at 9:18:20 PM.',
    'No exterior doors opened between 8:50 PM and the lockdown. Exactly three people were inside Wing B at 9:17 PM: Lead Researcher Dr. Arthur Miller, Laboratory Assistant Sarah Vance, and Night Security Guard James Mercer. All three have provided alibis—yet the Aegis-7 Micro-Cell has vanished, and one of them is lying.',
  ],
  floorplan: [
    {
      floor: '1F',
      label: '1st Floor — Lobby, Offices & East Stairwell Utility Door',
      description:
        'Main Lobby & Security Desk (Console 1F, monitored by Lobby Cam 1A, hardwired intercom to Central Dispatch, exterior lockdown switch), Dr. Miller’s Private Office (Office 1F-04), and the 1F East Stairwell Utility Door (monitored by Facilities magnetic contact sensor).',
    },
    {
      floor: '2F',
      label: '2nd Floor — Reference Library & Rear Service Door',
      description:
        'Reference Library with a Main Badge Door off the central stairwell plus a Rear Service Door—an unbadged, bidirectional internal staff lever door used for reference/supply carts connecting the rear stacks to the East Service Stairwell, monitored by Building Facilities HVAC magnetic contact sensors.',
    },
    {
      floor: '3F',
      label: '3rd Floor — Main Corridor, Cleanroom Lab 4 & Equipment Airlock',
      description:
        'Main 3F Corridor (monitored continuously by Corridor Cam 3A) leading to Cleanroom Lab 4’s Main Badge Door, plus the Lab 4 Equipment Airlock at the top of the East Service Stairwell (outside Corridor Cam 3A coverage; unlocked from the stairwell via a shared 6-digit Lab Tech maintenance PIN, opened from inside Lab 4 via a mechanical push-handle).',
    },
  ],
  transitBenchmarks: [
    {
      route:
        '1F Security Desk -> 3F Lab 4 (via Central Stairs/Elevator or East Stairwell — 2 full vertical floors + door entry)',
      minimumTime: '50–65 seconds one way (100–130s round trip, excluding vault operations)',
    },
    {
      route:
        '2F Library Rear Service Door -> 3F Lab 4 Equipment Airlock (1 flight of stairs + 6-digit PIN)',
      minimumTime: '25–35 seconds one way',
    },
  ],
  suspects: [
    {
      id: 'suspect-miller',
      name: 'Dr. Arthur Miller',
      role: 'Lead Researcher & Project Director (Aegis-7)',
      relationshipToAsset:
        'Chief designer of Aegis-7; holds Vault Unit B’s sole biometric override key.',
      initialNote:
        'Known friction with Meridian leadership over capped Aegis-7 patent royalties; had full evening access to Lab 4 before 9:00 PM.',
      statedAlibi:
        'Left Cleanroom Lab 4 at 9:00 PM and remained inside his 1st-floor office (1F-04) on a live investor board video call until after 9:24 PM.',
      statements: [
        {
          id: 'miller-s1',
          suspectId: 'suspect-miller',
          text: 'Sarah and I sealed Aegis-7 in Vault Unit B at 8:45 PM. I locked Lab 4 and walked down the 3rd-floor corridor at 9:00 PM sharp.',
        },
        {
          id: 'miller-s2',
          suspectId: 'suspect-miller',
          text: 'By 9:08 PM I was live on camera in an investor board call from my 1st-floor office—I never stepped away from my desk until after 9:24 PM.',
        },
        {
          id: 'miller-s3',
          suspectId: 'suspect-miller',
          text: 'My biometric key never left my belt all night. Whatever unlatched Vault Unit B at 9:17 PM did not use my biometric scan.',
        },
      ],
    },
    {
      id: 'suspect-sarah',
      name: 'Sarah Vance',
      role: 'Senior Laboratory Assistant (Cleanroom Lab 4)',
      relationshipToAsset:
        'Managed Lab 4’s cryogenic systems and weekly maintenance protocols (SOP-14) for 3 years.',
      initialNote:
        'Colleagues reported she has been under visible personal financial stress in recent weeks and had a heated disagreement with Dr. Miller earlier today.',
      statedAlibi:
        'Swiped into the 2nd-floor Reference Library at 8:55 PM to review patent binders and never stepped outside the library until security unlocked the floor at 9:30 PM.',
      statements: [
        {
          id: 'sarah-s1',
          suspectId: 'suspect-sarah',
          text: 'I swiped into the 2nd-floor Reference Library at 8:55 PM and stayed at Study Desk 4 the whole time—neither of the Library’s doors opened until security arrived at 9:30 PM.',
        },
        {
          id: 'sarah-s2',
          suspectId: 'suspect-sarah',
          text: 'I couldn’t bypass the 3rd-floor hallway camera or open Vault Unit B anyway—after 9:00 PM, only Dr. Miller’s biometric key can unlatch the vault.',
        },
        {
          id: 'sarah-s3',
          suspectId: 'suspect-sarah',
          text: 'I haven’t been near Vault Unit B or handled any chilled containment parts since 8:45 PM when Dr. Miller sealed the prototype for the night.',
        },
      ],
    },
    {
      id: 'suspect-james',
      name: 'James Mercer',
      role: 'Night Security Guard (Wing B Console)',
      relationshipToAsset:
        'Operates Wing B’s cameras, badge terminals, and exterior lockdown console.',
      initialNote:
        'Passed over twice for Chief of Site Security after eight years at Meridian, recently clashed with management over night-shift overtime cuts, and remarked to a coworker last month that he "knows every blind spot in Wing B."',
      statedAlibi:
        'Remained on duty at the 1st-floor lobby security desk; Corridor Cam 3A showed an empty 3rd-floor hallway all evening until the silent vault weight alert flashed at 9:17 PM.',
      statements: [
        {
          id: 'james-s1',
          suspectId: 'suspect-james',
          text: 'I stayed at the 1st-floor security desk all evening. I was on a live intercom call with Central Dispatch right through 9:15 to 9:16 PM.',
        },
        {
          id: 'james-s2',
          suspectId: 'suspect-james',
          text: 'I never looped or altered any footage—Corridor Cam 3A genuinely showed an empty 3rd-floor hallway straight from 9:01 PM to 9:20 PM.',
        },
        {
          id: 'james-s3',
          suspectId: 'suspect-james',
          text: 'No hallway siren went off at 9:17 PM—only a silent weight-drop alert on my console. I locked down Wing B’s exterior doors at 9:18 PM the second I saw it.',
        },
      ],
    },
  ],
  evidence: [
    {
      id: 'ev-corridor-log',
      code: 'E1',
      title: '3F Corridor Cam 3A & Main Badge Log',
      category: 'Digital / Access Log',
      location: 'Security Server Room (1F)',
      teaser:
        'Main corridor camera timestamps and badge-reader entries across Wing B.',
      findings: [
        '8:52:10 PM — Sarah Vance exits Lab 4 via the 3F main corridor carrying her black zippered insulated study portfolio (captured on Cam 3A).',
        '8:55:04 PM — Sarah Vance (Card S-204) swipes into the 2F Reference Library main door. No main-door badge exit recorded thereafter.',
        '9:00:18 PM — Dr. Arthur Miller (Card M-101) locks Lab 4’s main door and walks down the 3F corridor carrying his slim leather briefcase (captured on Cam 3A).',
        '9:02:11 PM — Dr. Arthur Miller (Card M-101) swipes into Office 1F-04.',
        '9:01:00 PM – 9:20:00 PM — Zero movement on Corridor Cam 3A, zero main-door badge swipes on Lab 4, and zero 2F or 3F badge swipes by James Mercer (Card J-019) or Dr. Miller (Card M-101) all evening.',
      ],
      factTags: [
        'Sarah badged into 2F Library at 8:55:04 PM',
        'Miller exited Lab 4 at 9:00:18 PM & entered 1F-04 at 9:02:11 PM',
        'Main 3F corridor empty 9:01–9:20 PM',
        'Zero 2F/3F badge swipes by James',
      ],
    },
    {
      id: 'ev-door-log',
      code: 'E2',
      title: 'Facilities Magnetic Door-Contact Log (East Service Stairwell)',
      category: 'Facilities Telemetry',
      location: 'Building Engineering Panel (Basement)',
      teaser:
        'HVAC pressure-regulation contact logs covering all three East Service Stairwell doors.',
      findings: [
        'Separate from Security’s badge system, Building Facilities logs every physical open/close cycle on all three doors bounding the East Service Stairwell (8:00:00 PM – 9:30:00 PM).',
        '1F East Stairwell Utility Door: 0 openings (remained continuously closed/sealed all evening).',
        '2F Library Rear Service Door (unbadged bidirectional internal staff lever door): 9:13:10 PM OPENED (9:13:15 PM CLOSED, 5s); 9:17:52 PM OPENED (9:17:57 PM CLOSED, 5s).',
        '3F Lab 4 Equipment Airlock Door: 9:13:45 PM OPENED (9:13:51 PM CLOSED, 6s); 9:17:25 PM OPENED (9:17:30 PM CLOSED, 5s).',
      ],
      factTags: [
        '1F stairwell utility door sealed (0 openings)',
        '2F Library Rear Door opened 9:13:10 PM & 9:17:52 PM',
        '3F Airlock opened 9:13:45 PM & 9:17:25 PM',
      ],
    },
    {
      id: 'ev-vault-sop',
      code: 'E3',
      title: 'Lab 4 SOP-14 Manual & Vault Unit B Diagnostic Dump',
      category: 'Technical / Forensic Dump',
      location: 'Cleanroom Lab 4 (3F)',
      teaser:
        'Cleanroom operating procedures and Vault Unit B’s electronic event telemetry.',
      findings: [
        'SOP-14 §3.1 (Equipment Airlock): Staff access Lab 4’s rear Equipment Airlock from the East Service Stairwell via a shared 6-digit Lab Tech maintenance PIN (no individual badge swipe; outside Corridor Cam 3A coverage) for liquid-nitrogen canister swaps.',
        'SOP-14 §4.2 (Cryo-Purge Maintenance Mode): Performed weekly by the Laboratory Assistant (and documented in Lab 4’s SOP manual known to Lab 4 personnel). Entering the Cryo-Purge sequence unlatches Vault Unit B for 90 seconds without Dr. Miller’s biometric key and mutes the audible corridor siren (sending only a silent weight-sensor alert to Console 1F if the prototype is lifted).',
        '8:45:00 PM — Vault sealed; plinth weight 380g, core temp -18°C.',
        '9:13:45 PM — 3F Equipment Airlock unlocked via shared Lab Tech PIN.',
        '9:15:40 PM — Cryo-Purge Maintenance Mode activated on Vault Unit B (Dr. Miller’s biometric key NOT used; 90-second unlatched window expires 9:17:10 PM).',
        '9:17:04 PM — Internal plinth weight dropped 380g -> 0g (84s into window); silent Priority-1 alert sent to 1F Security Console.',
        '9:17:25 PM — 3F Equipment Airlock opened from inside via push-handle.',
      ],
      factTags: [
        'Shared Tech PIN opened 3F Airlock at 9:13:45 PM',
        'Cryo-Purge Mode at 9:15:40 PM (No Biometric Key)',
        'Weight dropped 380g -> 0g at 9:17:04 PM',
      ],
    },
    {
      id: 'ev-forensics',
      code: 'E4',
      title: '365nm UV Forensic Swab & Thermal Calibration Report',
      category: 'Physical Forensics',
      location: 'Rapid Containment Sweep (Wing B, 9:25:00 PM)',
      teaser:
        'Ultraviolet trace-residue swabs and calibrated infrared thermal readings from the 9:25 PM sweep.',
      findings: [
        'Trace Material: Vault Unit B’s recessed lid gasket uses proprietary Amber Cryo-Gel (stored at -18°C). It is completely colorless under normal indoor lighting and fluoresces bright amber only under a 365nm UV lamp.',
        'Bench Thermal Calibration & Tolerances (Meridian Cryo-Safety Protocol): Regulated Wing B ambient air is 21.0°C ± 0.5°C; IR micro-thermometer accuracy is ± 0.5°C. Carrying a -18°C, 380g Aegis-7 casing inside a closed neoprene-lined portfolio for ~45–90s chills the inner lining to -6°C ± 2°C. Once removed and zipped shut, passive thermal recovery toward 21°C begins immediately at 2.0°C ± 0.3°C/min, reaching ambient equilibrium (within 1°C) in 14–18 minutes. By contrast, a thin residue smear on skin or a worn watchband equilibrates rapidly to ~28–30°C.',
        'Sarah Vance — Stainless-Steel Wristwatch Clasp: UV-POSITIVE for Vault Unit B Amber Cryo-Gel (at normal wrist temperature ~29°C; colorless under white light, consistent with her glove cuff pulling back slightly while reaching into the recessed vault chamber).',
        'Sarah Vance — Empty Zipped Black Insulated Vinyl Portfolio (Study Desk 4): UV-POSITIVE for matching Vault Unit B Amber Cryo-Gel along the interior neoprene lining, AND IR micro-thermometer measured 8.0°C ± 0.5°C (13°C below 21°C ambient).',
        'Thermal Inference & Bounds: Starting passive recovery around ~9:18:05 PM (after hiding the cell prior to the 9:18:20 PM lockdown), Δt ≈ 6.9 min predicts -6°C + (7 min × 2.0°C/min) = +8.0°C. With full tolerances (±2°C initial chill, ±0.3°C/min rate, ±0.5°C IR), 8.0°C ± 0.5°C at 9:25:00 PM reflects 5–10 minutes of passive recovery (removal ~9:15–9:20 PM; initial cryogenic chilling strictly no earlier than ~9:07 PM even under conservative 18-minute equilibration), ruling out 8:45 PM (40 minutes earlier).',
        'Dr. Arthur Miller (hands, cuffs, leather briefcase) and James Mercer (hands, uniform, console): UV-Negative (21°C ambient).',
      ],
      factTags: [
        'UV-positive Vault B Cryo-Gel on Sarah’s watch clasp (wrist temp)',
        'Empty zipped Desk 4 insulated portfolio UV-positive & 8.0°C ± 0.5°C at 9:25 PM',
        'Calibrated recovery (~5–10 min; strictly after 9:07 PM) refutes 8:45 PM contact',
      ],
    },
    {
      id: 'ev-it-telemetry',
      code: 'E5',
      title: 'IT Network, Communications & Workplace Audit',
      category: 'Digital Telemetry & Records',
      location: 'IT Audit Server (Meridian Network Ops)',
      teaser:
        'Workstation conference telemetry for Office 1F-04 plus lockdown network/account audit flags across Wing B.',
      findings: [
        'Office 1F-04 Video Conference Telemetry (Dr. Arthur Miller): 9:08:02 PM authenticated via physical office hardware token on Terminal 1F-04; continuous uninterrupted 30 fps live video stream (active facial tracking) and bidirectional voice audio confirmed by three external board members from 9:08:02 PM to 9:24:15 PM.',
        '9:14:10 PM – 9:19:30 PM: Dr. Miller was continuously live on camera, screen-sharing quarterly slides and answering verbal investor Q&A without interruption.',
        'Background Compliance Flag (Dr. Miller): One external email sent last week to rival consortium Helion Labs querying "independent commercialization options" after Meridian capped his patent royalties at 2%.',
        'Wing B Account & Wi-Fi Containment Audit (Sarah Vance — Account: svance): 8:57:14 PM cached Bank Foreclosure Notice PDF accessed from Study Desk 4 tablet on Wing B Wi-Fi — $140,000 defaulted family business loan with final court foreclosure deadline Monday, November 16.',
        '3:42:00 PM (flagged encrypted messaging-relay metadata & cached draft on Wing B Wi-Fi): Correspondence with outside hardware broker "Kestrel Acquisition" confirming $250,000 cash upon intact delivery of one working Aegis-7 Micro-Cell.',
        '4:30:00 PM (internal HR portal receipt): Automated notice informing Sarah that Dr. Miller removed her name as co-inventor from Friday’s final patent filing and scheduled her transfer off Lab 4 starting Monday.',
      ],
      factTags: [
        'Miller live on 1F webcam & audio 9:08:02–9:24:15 PM',
        'Sarah’s $140,000 loan foreclosure due Monday',
        'Sarah contacted outside broker ("Kestrel Acquisition") for $250,000 Aegis-7 sale',
        'HR notice: Sarah cut from patent & transferred Monday',
      ],
    },
    {
      id: 'ev-dispatch-audit',
      code: 'E6',
      title: 'CCTV Cryptographic Audit & External Dispatch Log',
      category: 'Security Audit',
      location: 'External Central Security Dispatch',
      teaser:
        'Third-party SHA-256 video integrity audit (1F Lobby & 3F Corridor) and external Central Dispatch hardwired intercom records.',
      findings: [
        'Corridor Cam 3A (3F Main Hallway, 8:00:00 PM – 9:30:00 PM): Frame-by-frame SHA-256 hash chain verified intact (0 dropped frames, 0 loop artifacts, zero console overrides). Confirms the 3F main corridor remained empty 9:01:00 PM – 9:20:00 PM.',
        'Lobby Cam 1A (1F Security Desk, 8:00:00 PM – 9:30:00 PM): Frame-by-frame SHA-256 hash chain verified intact (0 dropped frames). Shows James Mercer continuously present at Console 1F from 9:14:00 PM through 9:18:30 PM, operating the hardwired desk intercom and triggering the exterior lockdown console switch at 9:18:20 PM.',
        '9:12:40 PM — Routine perimeter check-in by James Mercer on hardwired 1F Lobby Desk intercom.',
        '9:15:20 PM – 9:16:35 PM — Continuous 75-second live two-way voice conversation (voiceprint verified) between Dispatch and James Mercer on the hardwired 1F Lobby Desk intercom reviewing an off-site backup generator telemetry fault—directly overlapping the 9:15:40 PM Cryo-Purge activation two floors up in 3F Lab 4.',
        '9:18:20 PM — Wing B exterior lockdown triggered from Console 1F; 9:18:25 PM — James reports the silent 9:17:04 PM Vault weight alert to Dispatch on the hardwired intercom and phones Dr. Miller.',
      ],
      factTags: [
        'Cam 3A & Lobby Cam 1A SHA-256 verified untampered',
        'James visible at 1F Console 9:14:00–9:18:30 PM',
        'James live on hardwired 1F intercom 9:15:20–9:16:35 PM (overlaps 9:15:40 Cryo-Purge)',
        'Exterior lockdown triggered 9:18:20 PM',
      ],
    },
  ],
  timeline: [
    {
      id: 'tl-01',
      timestamp: '8:45:00 PM',
      actor: 'Dr. Miller & Sarah Vance',
      summary: 'Aegis-7 (380g, -18°C) sealed inside Vault Unit B (3F Lab 4).',
      sourceEvidenceCode: null,
      requiredEvidenceId: null,
    },
    {
      id: 'tl-02',
      timestamp: '8:52:10 PM',
      actor: 'Sarah Vance',
      summary:
        'Exits Lab 4 main door into 3F corridor carrying black zippered insulated portfolio.',
      sourceEvidenceCode: 'E1',
      requiredEvidenceId: null,
    },
    {
      id: 'tl-03',
      timestamp: '8:55:04 PM',
      actor: 'Sarah Vance',
      summary: 'Swipes into 2F Reference Library main door (Card S-204).',
      sourceEvidenceCode: 'E1',
      requiredEvidenceId: null,
    },
    {
      id: 'tl-04',
      timestamp: '8:57:14 PM',
      actor: 'Sarah Vance',
      summary:
        'Accesses cached $140,000 Monday Bank Foreclosure Notice PDF on Study Desk 4 tablet.',
      sourceEvidenceCode: 'E5',
      requiredEvidenceId: 'ev-it-telemetry',
    },
    {
      id: 'tl-05',
      timestamp: '9:00:18 PM',
      actor: 'Dr. Arthur Miller',
      summary:
        'Locks Lab 4 main door (Card M-101) and exits down the 3F corridor.',
      sourceEvidenceCode: 'E1',
      requiredEvidenceId: null,
    },
    {
      id: 'tl-06',
      timestamp: '9:02:11 PM',
      actor: 'Dr. Arthur Miller',
      summary: 'Swipes into 1st-floor Office 1F-04 (Card M-101).',
      sourceEvidenceCode: 'E1',
      requiredEvidenceId: 'ev-corridor-log',
    },
    {
      id: 'tl-07',
      timestamp: '9:08:02 PM',
      actor: 'Dr. Arthur Miller',
      summary:
        'Joins continuous live 30 fps webcam & audio board conference on Terminal 1F-04 (through 9:24:15 PM).',
      sourceEvidenceCode: 'E5',
      requiredEvidenceId: 'ev-it-telemetry',
    },
    {
      id: 'tl-08',
      timestamp: '9:12:40 PM',
      actor: 'James Mercer',
      summary:
        'Completes routine perimeter check-in with Dispatch on hardwired 1F Lobby Desk intercom.',
      sourceEvidenceCode: 'E6',
      requiredEvidenceId: 'ev-dispatch-audit',
    },
    {
      id: 'tl-09',
      timestamp: '9:13:10 PM',
      actor: 'Unidentified Door Event',
      summary:
        '2F Library Rear Service Door opened (closed 9:13:15 PM); 1F stairwell utility door stays sealed (0 openings).',
      sourceEvidenceCode: 'E2',
      requiredEvidenceId: 'ev-door-log',
    },
    {
      id: 'tl-10',
      timestamp: '9:13:45 PM',
      actor: 'Unidentified PIN Entry',
      summary:
        '3F Lab 4 Equipment Airlock opened via shared 6-digit Lab Tech maintenance PIN (closed 9:13:51 PM).',
      sourceEvidenceCode: 'E3',
      requiredEvidenceId: 'ev-vault-sop',
    },
    {
      id: 'tl-11',
      timestamp: '9:14:00 PM',
      actor: 'James Mercer',
      summary:
        'Verified continuously seated at Console 1F on SHA-256 authenticated Lobby Cam 1A (through 9:18:30 PM).',
      sourceEvidenceCode: 'E6',
      requiredEvidenceId: 'ev-dispatch-audit',
    },
    {
      id: 'tl-12',
      timestamp: '9:15:20 PM',
      actor: 'James Mercer',
      summary:
        'Live voiceprint-verified 75-second intercom conversation with Central Dispatch on hardwired 1F Desk intercom (through 9:16:35 PM).',
      sourceEvidenceCode: 'E6',
      requiredEvidenceId: 'ev-dispatch-audit',
    },
    {
      id: 'tl-13',
      timestamp: '9:15:40 PM',
      actor: 'Vault Unit B (3F)',
      summary:
        'Cryo-Purge Maintenance Mode (SOP-14 §4.2) activated without Dr. Miller’s biometric key (90s unlatched window, siren muted).',
      sourceEvidenceCode: 'E3',
      requiredEvidenceId: 'ev-vault-sop',
    },
    {
      id: 'tl-14',
      timestamp: '9:17:04 PM',
      actor: 'CRIME EVENT (Vault Unit B)',
      summary:
        'Vault Unit B internal plinth weight drops 380g -> 0g; silent Priority-1 alert transmitted to Console 1F.',
      sourceEvidenceCode: null,
      requiredEvidenceId: null,
    },
    {
      id: 'tl-15',
      timestamp: '9:17:25 PM',
      actor: '3F Equipment Airlock',
      summary:
        'Equipment Airlock opened from inside Lab 4 into East Service Stairwell (closed 9:17:30 PM).',
      sourceEvidenceCode: 'E3',
      requiredEvidenceId: 'ev-vault-sop',
    },
    {
      id: 'tl-16',
      timestamp: '9:17:52 PM',
      actor: '2F Library Rear Door',
      summary:
        '2F Library Rear Service Door reopened (closed 9:17:57 PM), 27 seconds after 3F Airlock exit.',
      sourceEvidenceCode: 'E2',
      requiredEvidenceId: 'ev-door-log',
    },
    {
      id: 'tl-17',
      timestamp: '9:18:20 PM',
      actor: 'James Mercer',
      summary:
        'Triggers Wing B Exterior Lockdown from Console 1F; seals all 1F exterior exits.',
      sourceEvidenceCode: null,
      requiredEvidenceId: null,
    },
    {
      id: 'tl-18',
      timestamp: '9:25:00 PM',
      actor: 'Meridian Forensics',
      summary:
        'Rapid 365nm UV & IR sweep detects Vault B Amber Cryo-Gel on Sarah’s watch clasp (~29°C) and inside her empty zipped Desk 4 portfolio still chilled at 8.0°C ± 0.5°C.',
      sourceEvidenceCode: 'E4',
      requiredEvidenceId: 'ev-forensics',
    },
  ],
  solution: {
    culpritId: 'suspect-sarah',
    contradictions: [
      {
        id: 'c-alibi',
        statementId: 'sarah-s1',
        suspectId: 'suspect-sarah',
        evidenceId: 'ev-door-log',
        deductionSummary:
          'Broken Library Alibi: Sarah claimed neither Library door opened until 9:30 PM. Facilities sensors prove the 2F Library Rear Service Door opened at 9:13:10 PM and reopened at 9:17:52 PM—matching the 3F Airlock transitions (9:13:45 & 9:17:25) while the 1F stairwell utility door stayed sealed (0 openings).',
        confrontationResponse:
          '"Maybe an HVAC pressure shift rattled the back latch... Wait—twice, four minutes apart? I had my headphones on at Desk 4, I didn’t hear anything!"',
      },
      {
        id: 'c-method',
        statementId: 'sarah-s2',
        suspectId: 'suspect-sarah',
        evidenceId: 'ev-vault-sop',
        deductionSummary:
          'False Biometric Claim: Sarah claimed only Dr. Miller’s biometric key could unlatch Vault B after 9:00 PM. SOP-14 and Vault diagnostics prove someone used the unmonitored Equipment Airlock PIN (9:13:45 PM) and Cryo-Purge Maintenance Mode (9:15:40 PM)—bypassing biometrics for 90 seconds and muting the siren.',
        confrontationResponse:
          '"Cryo-Purge is in the SOP binder—Dr. Miller knows it too! Just because I run it every Friday doesn’t prove it was me up there!"',
      },
      {
        id: 'c-forensic',
        statementId: 'sarah-s3',
        suspectId: 'suspect-sarah',
        evidenceId: 'ev-forensics',
        deductionSummary:
          'Physical Proof After 9:07 PM: Sarah claimed she hadn’t touched Vault B since 8:45 PM. At 9:25 PM, UV forensics found colorless Vault B Amber Cryo-Gel on her watch clasp AND inside her zipped Desk 4 portfolio chilled to 8.0°C ± 0.5°C. Under the calibrated 14–18 min equilibration curve, cryogenic contact occurred strictly after 9:07 PM (~5–10 min recovery), refuting 8:45 PM.',
        confrontationResponse:
          'Sarah’s eyes freeze on her watch clasp and zipped Desk 4 portfolio: "...The gel is invisible under regular lights. I wiped my hands before leaving the airlock—I didn’t think to check the clasp or the lining."',
      },
    ],
    supportingEvidenceRules: {
      anchorEvidenceId: 'ev-forensics',
      corroborationEvidenceIds: ['ev-door-log', 'ev-vault-sop'],
      contextEvidenceIds: [
        'ev-corridor-log',
        'ev-it-telemetry',
        'ev-dispatch-audit',
      ],
    },
    hints: [
      {
        id: 'hint-1',
        order: 1,
        title: 'Clear Innocent Suspects Affirmatively',
        text: 'Check who is affirmatively accounted for on the 1st floor during 9:13–9:18 PM. Review Dr. Miller’s live webcam Q&A (E5) and James’s Lobby Cam 1A feed + 9:15:20–9:16:35 PM hardwired intercom call (E6) alongside the sealed 1F stairwell door (E2).',
      },
      {
        id: 'hint-2',
        order: 2,
        title: 'Trace the Closed Stairwell Route & Motive',
        text: 'Corridor Cam 3A wasn’t tampered with (E6), and the 1F stairwell door never opened (E2). Match the 2F Library Rear Door pulses (E2) against the 3F Airlock & SOP-14 procedure (E3), and inspect E5 for financial/communications audit flags.',
      },
      {
        id: 'hint-3',
        order: 3,
        title: 'Anchor Your Accusation with Direct Forensic Proof',
        text: 'An unbadged door (E2) and a shared PIN (E3) prove the route and method, not identity alone. Examine the UV Vault B Cryo-Gel trace and calibrated 8.0°C ± 0.5°C thermal reading inside Sarah’s Desk 4 portfolio (E4).',
      },
    ],
    scoringRules: {
      maxTotalScore: 1000,
      culpritPoints: 500,
      supportingEvidenceMaxPoints: 250,
      supportingFullProofPoints: 250,
      supportingPartialProofPoints: 125,
      supportingWeakCircumstantialPoints: 75,
      contradictionMaxPoints: 150,
      pointsPerContradiction: 50,
      evidenceCoverageMaxPoints: 50,
      precisionMaxPoints: 50,
      hintPenaltyPoints: 15,
      wrongLinkPenaltyPoints: 10,
      gradeThresholds: {
        S: 900,
        A: 750,
        B: 600,
      },
    },
    reveal: {
      culpritId: 'suspect-sarah',
      culpritName: 'Sarah Vance',
      primaryMotive:
        'Facing a court foreclosure deadline on Monday, November 16 for a defaulted $140,000 family business loan, Sarah arranged via encrypted messaging with outside hardware broker Kestrel Acquisition to steal and deliver a working Aegis-7 Micro-Cell for $250,000 cash (E5).',
      secondaryResentment:
        'Dr. Miller’s 4:30 PM HR notice removing her name from Friday’s final patent filing and transferring her off Lab 4 Monday deepened her bitterness, though urgent financial pressure and the outside sale drove the crime.',
      crimeReconstruction: [
        'At 8:55:04 PM, Sarah swiped into the 2F Reference Library main door carrying her black zippered insulated portfolio (E1), establishing a front-door alibi at Study Desk 4 (where she accessed her $140,000 foreclosure notice at 8:57:14 PM, E5).',
        'At 9:13:10 PM, while Dr. Miller was live on his 1F investor call (E5) and James was stationed at Console 1F (E6), Sarah stepped through the Library’s unbadged Rear Service Door (E2), climbed one flight (35s), and entered 3F Lab 4 through the camera-free Equipment Airlock at 9:13:45 PM using the shared Lab Tech PIN (E2, E3).',
        'At 9:15:40 PM—simultaneously while James spoke live on the hardwired 1F Lobby Desk intercom (9:15:20–9:16:35 PM, E6) and Dr. Miller led live video Q&A in 1F-04 (E5)—Sarah initiated Cryo-Purge Maintenance Mode (SOP-14 §4.2), unlatching Vault Unit B for 90 seconds without Miller’s biometric key and muting the corridor siren (E3).',
        'At 9:17:04 PM (84s into the window), she lifted the -18°C Aegis-7 Micro-Cell (380g -> 0g, E3). Her glove cuff shifted inside the recessed vault, smearing colorless UV-reactive Amber Cryo-Gel onto her wristwatch clasp; she dropped the freezing cell into her zippered insulated portfolio to carry it downstairs without frostbite, transferring gel onto the inner lining and chilling the enclosed pocket to -6°C ± 2°C (E4).',
        'She exited the Airlock at 9:17:25 PM (E2, E3), descended one flight (27s), re-entered the 2F Library Rear Door at 9:17:52 PM (E2), removed the cell from her portfolio around 9:18:05 PM to conceal it in the Library stacks beside Desk 4 (intending to smuggle it out the next morning for Kestrel Acquisition), and zipped the empty chilled portfolio shut just before James triggered Wing B’s exterior lockdown at 9:18:20 PM (E6).',
        'At 9:25:00 PM (~7 minutes of passive recovery), the rapid UV & IR sweep exposed the invisible Amber Cryo-Gel on Sarah’s watch clasp and inside her empty zipped Desk 4 portfolio—still measuring 8.0°C ± 0.5°C, ruling out her 8:45 PM claim (E4).',
      ],
      epilogue:
        'Once confronted with the forensic evidence, investigators searched the 2F Library shelves beside Study Desk 4 and recovered the Aegis-7 Micro-Cell intact.',
      innocenceClearances: [
        {
          suspectId: 'suspect-miller',
          suspectName: 'Dr. Arthur Miller',
          summary:
            'Affirmatively cleared by continuous 30 fps live webcam video & verbal Q&A from Office 1F-04 (9:08:02–9:24:15 PM, E5), corroborated by E1 (9:00:18 Lab 4 exit, 9:02:11 office entry) and E2 (1F stairwell utility door 0 openings).',
          clearingEvidenceIds: ['ev-it-telemetry', 'ev-corridor-log', 'ev-door-log'],
        },
        {
          suspectId: 'suspect-james',
          suspectName: 'James Mercer',
          summary:
            'Affirmatively cleared by SHA-256 verified Lobby Cam 1A (9:14:00–9:18:30 PM, E6), his simultaneous 9:15:20–9:16:35 PM live voiceprint-verified call on the hardwired 1F Desk intercom overlapping the 9:15:40 PM 3F Cryo-Purge (E6), untampered Corridor Cam 3A (E6), zero 2F/3F badge swipes (E1), sealed 1F stairwell door (0 openings, E2), and minimum 50–65s 1F->3F travel time.',
          clearingEvidenceIds: ['ev-dispatch-audit', 'ev-corridor-log', 'ev-door-log'],
        },
      ],
    },
  },
};
