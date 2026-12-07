import type { ServerCaseDefinition } from './types';

/**
 * Canonical Case Dossier (Easy-English Edition):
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
    location: 'Cleanroom Lab 4 (3rd Floor), Wing B — Meridian Research Lab',
    missingAsset:
      'Aegis-7 Solid-State Micro-Cell — a small, super-cold (-18°C) $4.2M power cell (380g) kept locked inside Vault Unit B.',
    totalEvidenceCount: 6,
    totalContradictionCount: 3,
    maxHints: 3,
  },
  incidentSummary: [
    'At 9:17 PM (9:17:04 PM), the weight sensor inside Vault Unit B on the 3rd floor dropped to zero—meaning the Aegis-7 power cell was just lifted out. Instead of a loud alarm, it sent a silent alert to the 1st-floor security desk.',
    'Night guard James Mercer saw the silent alert a moment later and locked all outside doors at 9:18 PM so nobody could leave the building.',
    'Only three people were inside the building: Head Scientist Dr. Arthur Miller, Lab Assistant Sarah Vance, and Security Guard James Mercer. Everyone has an excuse—but one of them is lying.',
  ],
  floorplan: [
    {
      floor: '1F',
      label: '1st Floor — Front Lobby, Guard Desk & Dr. Miller’s Office',
      description:
        'Has the Main Security Desk (watched by Lobby Cam 1A, with a wired desk phone to Central Dispatch and the building lockdown button), Dr. Miller’s Office (1F-04), and the 1st-floor Back Stairs Door (tracked by a door sensor).',
    },
    {
      floor: '2F',
      label: '2nd Floor — Library & Back Stairs Door',
      description:
        'Has the Reference Library with a Main Front Door (needs a badge swipe) plus a Back Service Door—a plain staff handle door with NO badge reader that leads straight into the East Back Stairs (tracked by building door sensors).',
    },
    {
      floor: '3F',
      label: '3rd Floor — Main Hallway, Lab 4 & Side Airlock Door',
      description:
        'Has the Main 3rd-Floor Hallway (watched by Corridor Cam 3A) and Lab 4’s Main Door, PLUS a hidden Side Airlock Door from the East Back Stairs that cameras CANNOT see (opened with a shared 6-digit Lab Tech PIN).',
    },
  ],
  transitBenchmarks: [
    {
      route: '1st Floor Guard Desk -> 3rd Floor Lab 4 (up 2 floors)',
      minimumTime: '50–65 seconds one way (about 2 minutes round trip)',
    },
    {
      route: '2nd Floor Library Back Door -> 3rd Floor Lab Side Door (up 1 floor)',
      minimumTime: '25–35 seconds one way',
    },
  ],
  suspects: [
    {
      id: 'suspect-miller',
      name: 'Dr. Arthur Miller',
      role: 'Head Scientist & Project Boss',
      relationshipToAsset:
        'Created the Aegis-7 power cell and carries the main fingerprint key for Vault Unit B.',
      initialNote:
        'Was upset with company bosses over his bonus pay, and was the last person seen locking Lab 4 at 9:00 PM.',
      statedAlibi:
        'Says he left Lab 4 at 9:00 PM and stayed in his 1st-floor office on a live video call until 9:24 PM.',
      statements: [
        {
          id: 'miller-s1',
          suspectId: 'suspect-miller',
          text: 'Sarah and I locked Aegis-7 inside Vault Unit B at 8:45 PM. I locked the lab and walked down the 3rd-floor hallway at 9:00 PM.',
        },
        {
          id: 'miller-s2',
          suspectId: 'suspect-miller',
          text: 'From 9:08 PM to 9:24 PM, I was live on webcam talking to company board members from my 1st-floor office—I never left my desk.',
        },
        {
          id: 'miller-s3',
          suspectId: 'suspect-miller',
          text: 'My fingerprint key stayed on my belt all night. Whoever opened Vault Unit B at 9:17 PM did NOT use my key.',
        },
      ],
    },
    {
      id: 'suspect-sarah',
      name: 'Sarah Vance',
      role: 'Lab Assistant (Cleanroom Lab 4)',
      relationshipToAsset:
        'Runs the weekly vault cleaning routine in Lab 4 and knows how all lab equipment works.',
      initialNote:
        'Coworkers noticed she has been worried about money lately, and she had an argument with Dr. Miller today.',
      statedAlibi:
        'Says she badged into the 2nd-floor Library at 8:55 PM to read files and never left the room until 9:30 PM.',
      statements: [
        {
          id: 'sarah-s1',
          suspectId: 'suspect-sarah',
          text: 'I badged into the 2nd-floor Library at 8:55 PM and stayed at Study Desk 4 the whole time—neither Library door opened until 9:30 PM.',
        },
        {
          id: 'sarah-s2',
          suspectId: 'suspect-sarah',
          text: 'I couldn’t sneak past the 3rd-floor camera or open Vault Unit B anyway—after 9:00 PM, only Dr. Miller’s fingerprint key can open that vault.',
        },
        {
          id: 'sarah-s3',
          suspectId: 'suspect-sarah',
          text: 'I haven’t gone near Vault Unit B or touched anything cold since 8:45 PM when Dr. Miller locked the power cell away.',
        },
      ],
    },
    {
      id: 'suspect-james',
      name: 'James Mercer',
      role: 'Night Security Guard (1st Floor Desk)',
      relationshipToAsset:
        'Watches the security cameras, door badge logs, and main lockdown button.',
      initialNote:
        'Was passed over for a promotion twice and once bragged that he knows every camera blind spot in the building.',
      statedAlibi:
        'Says he stayed at the 1st-floor front desk all night and locked the building right after seeing the 9:17 PM silent alert.',
      statements: [
        {
          id: 'james-s1',
          suspectId: 'suspect-james',
          text: 'I stayed at the 1st-floor security desk all night. I was talking live on the wired desk phone with Dispatch right around 9:15 to 9:16 PM.',
        },
        {
          id: 'james-s2',
          suspectId: 'suspect-james',
          text: 'I never faked or edited any camera video—the 3rd-floor hallway camera really was empty from 9:01 PM to 9:20 PM.',
        },
        {
          id: 'james-s3',
          suspectId: 'suspect-james',
          text: 'No loud alarm rang at 9:17 PM—only a silent weight alert popped up on my screen, and I locked the building doors at 9:18 PM.',
        },
      ],
    },
  ],
  evidence: [
    {
      id: 'ev-corridor-log',
      code: 'E1',
      title: 'Hallway Camera & Main Badge Log',
      category: 'Digital / Access Log',
      location: '1st Floor Security Room',
      teaser:
        'Shows who walked down the main hallway and who swiped their ID badge.',
      findings: [
        '8:52 PM — Sarah Vance leaves Lab 4 carrying her black zippered insulated study bag.',
        '8:55:04 PM — Sarah Vance (Card S-204) swipes into the 2nd-floor Library front door. Her badge is never used again.',
        '9:00:18 PM — Dr. Arthur Miller locks Lab 4’s main door and walks down the 3rd-floor hallway.',
        '9:02:11 PM — Dr. Miller swipes into his 1st-floor office (1F-04).',
        '9:01 PM – 9:20 PM — Nobody appears on the main 3rd-floor hallway camera, and Guard James Mercer never swipes onto the 2nd or 3rd floor.',
      ],
      factTags: [
        'Sarah badged into 2F Library at 8:55 PM',
        'Miller entered his 1F office at 9:02 PM',
        'Main 3F hallway empty 9:01–9:20 PM',
        'Zero upper-floor badge swipes by James',
      ],
    },
    {
      id: 'ev-door-log',
      code: 'E2',
      title: 'Back Stairs Door Sensor Log',
      category: 'Facilities Telemetry',
      location: 'Basement Building Control',
      teaser:
        'Tracks every time a door on the East Back Stairs opened or closed—even doors without badge readers.',
      findings: [
        'Every door on the East Back Stairs has a magnetic sensor that logs the exact second it opens.',
        '1st-Floor Back Stairs Door: 0 openings (stayed shut all night—nobody came up from the 1st floor!).',
        '2nd-Floor Library Back Door (plain handle, no badge needed): OPENED at 9:13:10 PM, and OPENED AGAIN at 9:17:52 PM.',
        '3rd-Floor Lab 4 Side Airlock Door: OPENED at 9:13:45 PM (35 seconds after the Library door!), and OPENED AGAIN at 9:17:25 PM.',
      ],
      factTags: [
        '1F stairs door never opened (0 openings)',
        '2F Library Back Door opened 9:13:10 PM & 9:17:52 PM',
        '3F Lab Side Door opened 9:13:45 PM & 9:17:25 PM',
      ],
    },
    {
      id: 'ev-vault-sop',
      code: 'E3',
      title: 'Lab 4 Rulebook & Vault Computer Log',
      category: 'Technical / Forensic Dump',
      location: 'Cleanroom Lab 4 (3rd Floor)',
      teaser:
        'Explains how the side door and Vault Unit B can be opened without a fingerprint key.',
      findings: [
        'Side Airlock Rule: Lab staff can enter Lab 4 from the back stairs using a shared 6-digit PIN—completely out of view of the hallway camera.',
        'Cleaning Trick (Cryo-Purge Maintenance Mode): Typing the weekly cleaning code unlocks Vault Unit B for 90 seconds WITHOUT Dr. Miller’s fingerprint key AND turns off the loud hallway siren!',
        '9:13:45 PM — Someone unlocked Lab 4’s side door from the back stairs using the shared 6-digit Lab PIN.',
        '9:15:40 PM — Someone turned on Cryo-Purge Maintenance Mode on Vault Unit B (Dr. Miller’s key was NOT used).',
        '9:17:04 PM — The 380g power cell was lifted out of the vault, and at 9:17:25 PM the side door opened from the inside.',
      ],
      factTags: [
        'Shared Lab PIN opened side door at 9:13:45 PM',
        'Cryo-Purge Maintenance Mode unlocked vault without Miller’s key',
        'Power cell lifted out at 9:17:04 PM',
      ],
    },
    {
      id: 'ev-forensics',
      code: 'E4',
      title: 'UV Light & Cold Bag Check',
      category: 'Physical Forensics',
      location: 'Building Search (9:25 PM)',
      teaser:
        'UV light checks for invisible vault gel and temperature checks on everyone’s belongings at 9:25 PM.',
      findings: [
        'Invisible Vault Gel: Vault Unit B’s lid has special Amber Cryo-Gel (-18°C). It looks clear in normal light, but glows bright orange under a UV lamp.',
        'Sarah’s Watch: Glowed bright orange under UV light with Amber Cryo-Gel—showing her wrist brushed the inside of the vault.',
        'Sarah’s Bag on Library Desk 4: Her empty zipped black bag ALSO glowed with Amber Cryo-Gel inside AND was still freezing cold at 8.0°C ± 0.5°C at 9:25 PM (normal room air is 21°C).',
        'What the Cold Bag Proves: An empty bag warms up fast. Still being 8.0°C ± 0.5°C at 9:25 PM proves the freezing power cell was inside her bag around 9:17 PM—NOT back at 8:45 PM!',
        'Dr. Miller & Guard James Mercer: Both tested completely clean (no gel, normal 21°C room temperature).',
      ],
      factTags: [
        'Invisible Amber Cryo-Gel found on Sarah’s watch',
        'Sarah’s empty Desk 4 bag had gel & measured 8.0°C ± 0.5°C at 9:25 PM',
        'Cold temperature proves contact around 9:17 PM, not 8:45 PM',
      ],
    },
    {
      id: 'ev-it-telemetry',
      code: 'E5',
      title: 'Computer, Video Call & Wi-Fi Check',
      category: 'Digital Telemetry & Records',
      location: 'IT Server Room',
      teaser:
        'Checks Dr. Miller’s live video call and suspicious messages on the building Wi-Fi.',
      findings: [
        'Dr. Miller’s Video Call: Confirmed 100% real and live on webcam from 9:08 PM to 9:24 PM in his 1st-floor office. Three outside board members watched him talk non-stop through 9:17 PM.',
        'Sarah’s Money Trouble (8:57 PM): On her Library tablet, Sarah opened a bank warning showing she owes $140,000 by Monday or loses her family business.',
        'Secret Buyer Deal (3:42 PM): Wi-Fi logs caught a message from Sarah to an outside buyer named "Kestrel Acquisition" offering her $250,000 cash for one stolen Aegis-7 cell.',
        'Work Anger (4:30 PM): An HR email told Sarah that Dr. Miller took her name off the project patent and moved her off Lab 4 starting Monday.',
      ],
      factTags: [
        'Miller was live on webcam 9:08–9:24 PM',
        'Sarah owes $140,000 by Monday',
        'Outside buyer Kestrel Acquisition offered Sarah $250,000',
        'Sarah was cut from the patent at 4:30 PM',
      ],
    },
    {
      id: 'ev-dispatch-audit',
      code: 'E6',
      title: 'Camera Tamper Check & Guard Phone Log',
      category: 'Security Audit',
      location: 'Outside Security HQ',
      teaser:
        'Checks if any security cameras were faked and verifies Guard James Mercer’s phone calls.',
      findings: [
        'Cameras Were NOT Faked: An outside SHA-256 digital check proves neither the 3rd-floor hallway camera nor the 1st-floor lobby camera was looped, edited, or paused.',
        'Lobby Camera Proof: Shows Guard James Mercer sitting at his 1st-floor desk the entire time from 9:14 PM to 9:18:30 PM.',
        'Live Desk Phone Call (9:15:20 PM – 9:16:35 PM): Outside phone records prove James was talking live on his wired 1st-floor desk phone at the exact moment someone typed the 9:15:40 PM vault code upstairs!',
        '9:18:20 PM — James hit the lockdown button and reported the theft.',
      ],
      factTags: [
        'Cameras verified real & untampered (SHA-256)',
        'James seen at 1F desk 9:14–9:18:30 PM',
        'James on wired 1F phone 9:15:20–9:16:35 PM during vault unlock',
      ],
    },
  ],
  timeline: [
    {
      id: 'tl-01',
      timestamp: '8:45:00 PM',
      actor: 'Dr. Miller & Sarah Vance',
      summary: 'Aegis-7 power cell locked inside Vault Unit B on the 3rd floor.',
      sourceEvidenceCode: null,
      requiredEvidenceId: null,
    },
    {
      id: 'tl-02',
      timestamp: '8:52:10 PM',
      actor: 'Sarah Vance',
      summary: 'Leaves Lab 4 carrying her black zippered insulated bag.',
      sourceEvidenceCode: 'E1',
      requiredEvidenceId: null,
    },
    {
      id: 'tl-03',
      timestamp: '8:55:04 PM',
      actor: 'Sarah Vance',
      summary: 'Swipes her badge (Card S-204) into the 2nd-floor Library front door.',
      sourceEvidenceCode: 'E1',
      requiredEvidenceId: null,
    },
    {
      id: 'tl-04',
      timestamp: '8:57:14 PM',
      actor: 'Sarah Vance',
      summary: 'Reads her $140,000 Monday bank deadline letter on her Library tablet.',
      sourceEvidenceCode: 'E5',
      requiredEvidenceId: 'ev-it-telemetry',
    },
    {
      id: 'tl-05',
      timestamp: '9:00:18 PM',
      actor: 'Dr. Arthur Miller',
      summary: 'Locks Lab 4’s main door and walks down the 3rd-floor hallway.',
      sourceEvidenceCode: 'E1',
      requiredEvidenceId: null,
    },
    {
      id: 'tl-06',
      timestamp: '9:02:11 PM',
      actor: 'Dr. Arthur Miller',
      summary: 'Swipes into his 1st-floor office (1F-04).',
      sourceEvidenceCode: 'E1',
      requiredEvidenceId: 'ev-corridor-log',
    },
    {
      id: 'tl-07',
      timestamp: '9:08:02 PM',
      actor: 'Dr. Arthur Miller',
      summary: 'Starts a non-stop live webcam call with board members until 9:24 PM.',
      sourceEvidenceCode: 'E5',
      requiredEvidenceId: 'ev-it-telemetry',
    },
    {
      id: 'tl-08',
      timestamp: '9:12:40 PM',
      actor: 'James Mercer',
      summary: 'Checks in with Dispatch from his wired 1st-floor desk phone.',
      sourceEvidenceCode: 'E6',
      requiredEvidenceId: 'ev-dispatch-audit',
    },
    {
      id: 'tl-09',
      timestamp: '9:13:10 PM',
      actor: '2F Library Back Door',
      summary: 'Library Back Door opens into the back stairs (1st-floor door has 0 openings).',
      sourceEvidenceCode: 'E2',
      requiredEvidenceId: 'ev-door-log',
    },
    {
      id: 'tl-10',
      timestamp: '9:13:45 PM',
      actor: '3F Lab Side Door',
      summary: 'Lab 4’s hidden side door opens using the shared 6-digit Lab PIN.',
      sourceEvidenceCode: 'E3',
      requiredEvidenceId: 'ev-vault-sop',
    },
    {
      id: 'tl-11',
      timestamp: '9:14:00 PM',
      actor: 'James Mercer',
      summary: 'Seen sitting at the 1st-floor security desk on Lobby Cam 1A through 9:18:30 PM.',
      sourceEvidenceCode: 'E6',
      requiredEvidenceId: 'ev-dispatch-audit',
    },
    {
      id: 'tl-12',
      timestamp: '9:15:20 PM',
      actor: 'James Mercer',
      summary: 'Talks live on the wired 1st-floor desk phone with Dispatch until 9:16:35 PM.',
      sourceEvidenceCode: 'E6',
      requiredEvidenceId: 'ev-dispatch-audit',
    },
    {
      id: 'tl-13',
      timestamp: '9:15:40 PM',
      actor: 'Vault Unit B (3rd Floor)',
      summary: 'Cryo-Purge Maintenance Mode unlocks the vault for 90s and mutes the alarm.',
      sourceEvidenceCode: 'E3',
      requiredEvidenceId: 'ev-vault-sop',
    },
    {
      id: 'tl-14',
      timestamp: '9:17:04 PM',
      actor: 'THE THEFT (Vault Unit B)',
      summary: 'The power cell is lifted out of Vault Unit B; a silent alert goes to the 1st floor.',
      sourceEvidenceCode: null,
      requiredEvidenceId: null,
    },
    {
      id: 'tl-15',
      timestamp: '9:17:25 PM',
      actor: '3F Lab Side Door',
      summary: 'Someone pushes open Lab 4’s side door into the back stairs.',
      sourceEvidenceCode: 'E3',
      requiredEvidenceId: 'ev-vault-sop',
    },
    {
      id: 'tl-16',
      timestamp: '9:17:52 PM',
      actor: '2F Library Back Door',
      summary: 'Library Back Door opens again—just 27 seconds after the Lab side door closed!',
      sourceEvidenceCode: 'E2',
      requiredEvidenceId: 'ev-door-log',
    },
    {
      id: 'tl-17',
      timestamp: '9:18:20 PM',
      actor: 'James Mercer',
      summary: 'Locks down all outside building doors from the 1st-floor desk.',
      sourceEvidenceCode: null,
      requiredEvidenceId: null,
    },
    {
      id: 'tl-18',
      timestamp: '9:25:00 PM',
      actor: 'UV & Temperature Check',
      summary: 'Finds invisible Amber Cryo-Gel on Sarah’s watch and inside her cold 8.0°C ± 0.5°C bag.',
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
          'Lie Caught — She Left the Library: Sarah said neither Library door opened until 9:30 PM. But Door Log E2 proves the Library’s unbadged Back Door opened at 9:13:10 PM and again at 9:17:52 PM—matching the exact seconds someone went up the stairs to Lab 4!',
        confrontationResponse:
          '"Maybe an HVAC pressure shift rattled the back latch... Wait—twice, four minutes apart? I had my headphones on at Desk 4, I didn’t hear anything!"',
      },
      {
        id: 'c-method',
        statementId: 'sarah-s2',
        suspectId: 'suspect-sarah',
        evidenceId: 'ev-vault-sop',
        deductionSummary:
          'Lie Caught — No Fingerprint Key Needed: Sarah said only Dr. Miller’s fingerprint key could open the vault. Clue E3 proves the thief used the side door PIN and Cryo-Purge Maintenance Mode—a weekly cleaning trick Sarah runs herself—to open the vault and mute the alarm!',
        confrontationResponse:
          '"Cryo-Purge is in the SOP binder—Dr. Miller knows it too! Just because I run it every Friday doesn’t prove it was me up there!"',
      },
      {
        id: 'c-forensic',
        statementId: 'sarah-s3',
        suspectId: 'suspect-sarah',
        evidenceId: 'ev-forensics',
        deductionSummary:
          'Lie Caught — Caught Red-Handed by Gel & Cold Bag: Sarah said she hadn’t touched anything cold since 8:45 PM. Clue E4 found invisible Vault Amber Cryo-Gel on her watch AND inside her empty bag, which was still freezing at 8.0°C ± 0.5°C at 9:25 PM—proving she carried the stolen cell at 9:17 PM!',
        confrontationResponse:
          'Sarah stares at her watch and her cold black bag: "...The gel is invisible in normal light. I wiped my hands before leaving the lab—I didn’t realize it got on my watch and inside my bag."',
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
        title: 'First, Rule Out the Two Innocent People',
        text: 'Check who could NOT have gone upstairs at 9:17 PM: Clue E5 proves Dr. Miller was live on webcam, Clue E6 proves Guard James was on his 1st-floor desk phone, and Clue E2 shows the 1st-floor stairs door never opened.',
      },
      {
        id: 'hint-2',
        order: 2,
        title: 'Follow the Secret Back Stairs Route',
        text: 'Look at Clue E2 (the 2nd-floor Library Back Door opened at 9:13 PM & 9:17 PM) and Clue E3 (the side door PIN and Cryo-Purge cleaning trick). Compare both against Sarah’s first two statements!',
      },
      {
        id: 'hint-3',
        order: 3,
        title: 'Check the Physical Proof on Sarah’s Bag',
        text: 'Open Clue E4! Invisible vault gel on Sarah’s watch and her 8.0°C ± 0.5°C cold bag prove she carried the stolen cell at 9:17 PM. Pair E4 with E2 or E3 for a full-score accusation!',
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
        'Needing money fast before a Monday bank deadline on a $140,000 family loan, Sarah made a secret deal with outside buyer Kestrel Acquisition to sell the stolen Aegis-7 cell for $250,000 cash (E5).',
      secondaryResentment:
        'Finding out at 4:30 PM that Dr. Miller cut her name from the patent and moved her off Lab 4 pushed her over the edge.',
      crimeReconstruction: [
        '8:55 PM — Sarah swiped into the 2nd-floor Library carrying her insulated black bag so the badge log would make it look like she stayed there all night (E1).',
        '9:13 PM — While Dr. Miller was on his webcam call (E5) and James was at the 1st-floor desk (E6), Sarah slipped out the Library’s unbadged Back Door, walked up one flight of stairs, and entered Lab 4’s hidden side door using the shared Lab PIN (E2, E3).',
        '9:15:40 PM — She typed in the weekly Cryo-Purge cleaning code, which unlocked Vault Unit B for 90 seconds without Dr. Miller’s key and silenced the loud alarm (E3).',
        '9:17:04 PM — She lifted out the freezing -18°C power cell. Invisible Amber Cryo-Gel rubbed onto her watch, and placing the cell inside her black bag left gel inside and chilled the bag (E4).',
        '9:17:25 PM — She hurried back down the stairs into the Library by 9:17:52 PM (E2), hid the power cell behind books near Desk 4, and zipped her empty cold bag shut right before the 9:18 PM lockdown (E6).',
        '9:25 PM — The UV lamp and thermometer caught the glowing gel on her watch and her still-cold 8.0°C ± 0.5°C bag, proving she lied (E4).',
      ],
      epilogue:
        'When shown the glowing gel and cold bag, Sarah confessed—and police found the missing Aegis-7 cell hidden on the Library shelf right beside her desk.',
      innocenceClearances: [
        {
          suspectId: 'suspect-miller',
          suspectName: 'Dr. Arthur Miller',
          summary:
            '100% Innocent: He was live on video and voice with three board members in his 1st-floor office from 9:08 PM to 9:24 PM (E5), and the 1st-floor back stairs door never opened (E2).',
          clearingEvidenceIds: ['ev-it-telemetry', 'ev-corridor-log', 'ev-door-log'],
        },
        {
          suspectId: 'suspect-james',
          suspectName: 'James Mercer',
          summary:
            '100% Innocent: Untampered Lobby Cam 1A shows him at his 1st-floor desk from 9:14 to 9:18:30 PM, and he was talking live on his wired desk phone from 9:15:20 to 9:16:35 PM while the vault was unlocked two floors up (E6).',
          clearingEvidenceIds: ['ev-dispatch-audit', 'ev-corridor-log', 'ev-door-log'],
        },
      ],
    },
  },
};
