import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  badgesCatalog,
  communityPosts,
  flashcardDecks,
  flashcards,
  noteComments,
  notes,
  postReplies,
  quizzes,
  studyGroupItems,
  studyGroupMembers,
  studyGroups,
  subjectsCatalog,
  users,
} from './schema.ts';
import { BADGE_DEFINITIONS } from '../utils/studoraLogic.ts';

let seedPromise: Promise<void> | null = null;
let seededDone = false;

export async function ensureSampleSeeded(): Promise<void> {
  if (seededDone) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const [{ value: notesCount }] = await db.select({ value: count() }).from(notes);
      const [{ value: badgeCount }] = await db.select({ value: count() }).from(badgesCatalog);

      if (badgeCount === 0) {
        await db
          .insert(badgesCatalog)
          .values(
            BADGE_DEFINITIONS.map((b) => ({
              code: b.code,
              name: b.name,
              description: b.description,
              xpThreshold: b.xpThreshold,
              criteria: b.description,
            }))
          )
          .onConflictDoNothing();
      }

      const [{ value: catalogCount }] = await db.select({ value: count() }).from(subjectsCatalog);
      if (catalogCount === 0) {
        await db.insert(subjectsCatalog).values([
          {
            name: 'Physics',
            board: 'Kerala State',
            classLevel: 'Class 12',
            chapters: ['Electric Charges and Fields', 'Current Electricity', 'Ray Optics and Optical Instruments', 'Dual Nature of Radiation'],
          },
          {
            name: 'Chemistry',
            board: 'CBSE',
            classLevel: 'Class 12',
            chapters: ['Solutions', 'Electrochemistry', 'Haloalkanes and Haloarenes', 'Aldehydes, Ketones and Carboxylic Acids'],
          },
          {
            name: 'Mathematics',
            board: 'ICSE',
            classLevel: 'Class 10',
            chapters: ['Quadratic Equations', 'Arithmetic Progression', 'Trigonometrical Identities', 'Mensuration'],
          },
          {
            name: 'Biology',
            board: 'Kerala State',
            classLevel: 'Class 11',
            chapters: ['Cell Cycle and Cell Division', 'Photosynthesis in Higher Plants', 'Breathing and Exchange of Gases'],
          },
          {
            name: 'Computer Science',
            board: 'CBSE',
            classLevel: 'Class 12',
            chapters: ['Exception Handling in Python', 'Database Concepts & SQL', 'Computer Networks'],
          },
          {
            name: 'Social Science',
            board: 'CBSE',
            classLevel: 'Class 10',
            chapters: ['Nationalism in India', 'Resources and Development', 'Power Sharing'],
          },
          {
            name: 'English',
            board: 'ICSE',
            classLevel: 'Class 9',
            chapters: ['Grammar & Composition', 'Julius Caesar Act I-II', 'Short Stories Appreciation'],
          },
        ]);
      }

      if (notesCount > 0) {
        seededDone = true;
        return;
      }

      // Sample contributor profiles (non-login demo authors for clearly marked sample content)
      const sampleAuthors = await db
        .insert(users)
        .values([
          {
            uid: 'sample_author_ananya',
            email: 'ananya.sample@studora.edu.in',
            username: 'ananya_menon',
            fullName: 'Ananya Menon',
            avatarUrl: '/src/assets/images/avatar_student_ananya_1796396092170.jpg',
            bio: 'Plus Two Science student in Thrissur sharing neat SCERT & NCERT revision sheets.',
            school: 'St. Marys HSS, Thrissur',
            classLevel: 'Class 12',
            board: 'Kerala State',
            syllabus: 'SCERT Kerala',
            preferredLanguage: 'English',
            subjects: ['Physics', 'Chemistry', 'Mathematics'],
            interests: ['Optics', 'Organic Mechanisms', 'KEAM Prep'],
            xp: 420,
            level: 5,
            badges: ['first_note', 'helpful_peer', 'knowledge_builder', 'syllabus_mentor'],
            isDemo: true,
          },
          {
            uid: 'sample_author_arjun',
            email: 'arjun.sample@studora.edu.in',
            username: 'arjun_nair',
            fullName: 'Arjun Nair',
            bio: 'CBSE Class 12 PCMB peer mentor. Organizing formula digests and problem sets.',
            school: 'Chinmaya Vidyalaya, Kochi',
            classLevel: 'Class 12',
            board: 'CBSE',
            syllabus: 'NCERT',
            preferredLanguage: 'English',
            subjects: ['Chemistry', 'Biology', 'Physics'],
            interests: ['Organic Chemistry', 'Genetics'],
            xp: 310,
            level: 4,
            badges: ['first_note', 'helpful_peer', 'knowledge_builder'],
            isDemo: true,
          },
          {
            uid: 'sample_author_diya',
            email: 'diya.sample@studora.edu.in',
            username: 'diya_thomas',
            fullName: 'Diya Thomas',
            bio: 'Class 10 ICSE student building concise History, Mathematics, and Python guides.',
            school: 'Loyola School, Thiruvananthapuram',
            classLevel: 'Class 10',
            board: 'ICSE',
            syllabus: 'CISCE',
            preferredLanguage: 'English',
            subjects: ['Mathematics', 'Computer Science', 'Social Science'],
            interests: ['Algebra', 'Java & Python', 'Board Revision'],
            xp: 245,
            level: 3,
            badges: ['first_note', 'knowledge_builder'],
            isDemo: true,
          },
        ])
        .onConflictDoNothing()
        .returning();

      if (sampleAuthors.length < 3) {
        seededDone = true;
        return;
      }

      const [ananya, arjun, diya] = sampleAuthors;

      const insertedNotes = await db
        .insert(notes)
        .values([
          {
            authorId: ananya.id,
            title: 'Ray Optics & Optical Instruments — Complete Derivation & Lens Formula Sheet',
            description:
              'Handwritten grid-paper diagrams covering thin lens equation, magnification sign convention, and prism minimum deviation formula for SCERT Plus Two Physics.',
            contentBody:
              'Key Formulas:\n1. Lens Formula: 1/f = 1/v - 1/u (with New Cartesian sign convention).\n2. Lens Maker Formula: 1/f = (n21 - 1)(1/R1 - 1/R2).\n3. Prism Minimum Deviation: n = sin((A + Dm)/2) / sin(A/2).\n4. Compound Microscope total magnification M = (L / fo) * (1 + D / fe).',
            subject: 'Physics',
            classLevel: 'Class 12',
            board: 'Kerala State',
            syllabus: 'SCERT Kerala',
            chapter: 'Chapter 9: Ray Optics and Optical Instruments',
            tags: ['ray-optics', 'derivations', 'scert-plus-two', 'diagrams'],
            fileUrl: '/src/assets/images/note_physics_optics_1796396091167.jpg',
            fileType: 'image',
            fileName: 'ray_optics_scert_notes.jpg',
            allowDownload: true,
            isFeatured: true,
            likesCount: 48,
            downloadsCount: 34,
            viewsCount: 162,
            isDemo: true,
          },
          {
            authorId: arjun.id,
            title: 'Electrophilic Aromatic Substitution & Benzene Reaction Mechanisms',
            description:
              'Clean step-by-step reaction mechanisms for halogenation, nitration (Wheland intermediate), and Friedel-Crafts alkylation for CBSE Class 12 Board revision.',
            contentBody:
              'Electrophilic Aromatic Substitution (EAS) follows 3 core steps:\n1. Generation of the electrophile (e.g., NO2+ nitronium ion from HNO3 + H2SO4).\n2. Formation of resonance-stabilized arenium (Wheland) carbocation intermediate.\n3. Loss of proton (H+) to restore aromaticity of the benzene ring.',
            subject: 'Chemistry',
            classLevel: 'Class 12',
            board: 'CBSE',
            syllabus: 'NCERT',
            chapter: 'Unit 10: Haloalkanes, Haloarenes & Aromatic Rings',
            tags: ['organic-chemistry', 'mechanisms', 'ncert', 'board-exam'],
            fileUrl: '/src/assets/images/note_chemistry_organic_1796396091488.jpg',
            fileType: 'image',
            fileName: 'organic_aromatic_mechanisms.jpg',
            allowDownload: true,
            isFeatured: true,
            likesCount: 39,
            downloadsCount: 28,
            viewsCount: 134,
            isDemo: true,
          },
          {
            authorId: diya.id,
            title: 'Quadratic Equations & Discriminant Nature of Roots — ICSE Class 10',
            description:
              'Structured summary with solved word problems on speed-distance, consecutive numbers, and discriminant cases (D > 0, D = 0, D < 0).',
            contentBody:
              'Standard Form: ax^2 + bx + c = 0 (a != 0).\nQuadratic Formula: x = (-b +/- sqrt(b^2 - 4ac)) / 2a.\nNature of Roots:\n- D > 0: Two distinct real roots\n- D = 0: Two equal real roots\n- D < 0: No real roots (imaginary)',
            subject: 'Mathematics',
            classLevel: 'Class 10',
            board: 'ICSE',
            syllabus: 'CISCE',
            chapter: 'Chapter 5: Quadratic Equations',
            tags: ['algebra', 'icse-10', 'formula-sheet'],
            fileType: 'richtext',
            allowDownload: true,
            isFeatured: true,
            likesCount: 27,
            downloadsCount: 19,
            viewsCount: 98,
            isDemo: true,
          },
          {
            authorId: ananya.id,
            title: 'Photosynthesis Light & Calvin Cycle Quick Reference (Class 11 Biology)',
            description:
              'Comparison table of C3 vs C4 pathways, cyclic vs non-cyclic photophosphorylation, and chemiosmotic hypothesis checkpoints.',
            contentBody:
              'Light Reaction occurs in Thylakoid membranes (produces ATP + NADPH).\nCalvin Cycle occurs in Stroma:\n1. Carboxylation (RuBisCO fixes CO2 to RuBP forming 3-PGA).\n2. Reduction (uses 2 ATP and 2 NADPH per CO2).\n3. Regeneration of RuBP (uses 1 ATP).',
            subject: 'Biology',
            classLevel: 'Class 11',
            board: 'Kerala State',
            syllabus: 'SCERT Kerala',
            chapter: 'Chapter 11: Photosynthesis in Higher Plants',
            tags: ['botany', 'calvin-cycle', 'scert-plus-one'],
            fileType: 'richtext',
            allowDownload: true,
            isFeatured: false,
            likesCount: 22,
            downloadsCount: 15,
            viewsCount: 74,
            isDemo: true,
          },
          {
            authorId: diya.id,
            title: 'SQL Joins, Group By & Python File Handling Cheat Sheet',
            description:
              'Practical syntax examples for CBSE Class 12 Computer Science board practicals and 5-mark SQL output questions.',
            contentBody:
              'SQL Essentials:\n- SELECT dept, COUNT(*) FROM employees GROUP BY dept HAVING COUNT(*) > 2;\n- INNER JOIN returns matching rows across tables.\nPython CSV & Binary Files:\n- Always use `with open("data.csv", "r", newline="") as f:` to auto-close file handles.',
            subject: 'Computer Science',
            classLevel: 'Class 12',
            board: 'CBSE',
            syllabus: 'NCERT',
            chapter: 'Chapter 8: Database Concepts and SQL',
            tags: ['sql', 'python', 'practical-exam'],
            fileType: 'richtext',
            allowDownload: true,
            isFeatured: false,
            likesCount: 31,
            downloadsCount: 24,
            viewsCount: 112,
            isDemo: true,
          },
        ])
        .returning();

      if (insertedNotes[0]) {
        await db.insert(noteComments).values([
          {
            noteId: insertedNotes[0].id,
            authorId: arjun.id,
            content: 'The prism minimum deviation ray diagram is super clear. Helped me fix my sign convention mistake!',
          },
          {
            noteId: insertedNotes[0].id,
            authorId: diya.id,
            content: 'Thank you for sharing the lens maker formula steps in one clean sheet.',
          },
        ]);
      }

      const insertedGroups = await db
        .insert(studyGroups)
        .values([
          {
            creatorId: ananya.id,
            name: 'SCERT Plus Two Physics & Maths Circle',
            description: 'Daily derivation practice, past-year Kerala HSE question paper discussions, and doubt clearing.',
            subject: 'Physics',
            classLevel: 'Class 12',
            board: 'Kerala State',
            isPrivate: false,
            inviteCode: 'SCERT12',
            coverUrl: '/src/assets/images/group_science_circle_1796396092222.jpg',
            isDemo: true,
          },
          {
            creatorId: arjun.id,
            name: 'CBSE Class 12 Organic & Physical Chem Lab',
            description: 'Mechanism drills, named reactions flashcards, and NCERT exemplar numericals every weekend.',
            subject: 'Chemistry',
            classLevel: 'Class 12',
            board: 'CBSE',
            isPrivate: false,
            inviteCode: 'CHEM12X',
            isDemo: true,
          },
          {
            creatorId: diya.id,
            name: 'ICSE Class 10 Board Prep Guild',
            description: 'Focused Mathematics, Computer Applications, and English Literature revision sprints.',
            subject: 'Mathematics',
            classLevel: 'Class 10',
            board: 'ICSE',
            isPrivate: false,
            inviteCode: 'ICSE10G',
            isDemo: true,
          },
        ])
        .returning();

      if (insertedGroups[0]) {
        await db.insert(studyGroupMembers).values([
          { groupId: insertedGroups[0].id, userId: ananya.id, role: 'admin' },
          { groupId: insertedGroups[0].id, userId: arjun.id, role: 'member' },
          { groupId: insertedGroups[1].id, userId: arjun.id, role: 'admin' },
          { groupId: insertedGroups[2].id, userId: diya.id, role: 'admin' },
        ]);

        await db.insert(studyGroupItems).values([
          {
            groupId: insertedGroups[0].id,
            authorId: ananya.id,
            itemType: 'announcement',
            title: 'Sunday Ray Optics Timed Mock Session',
            content: 'We will solve 15 SCERT previous-year Ray Optics numericals together at 5:00 PM IST. Please revise the prism formula beforehand.',
            scheduledAt: 'Sunday, 5:00 PM IST',
          },
          {
            groupId: insertedGroups[0].id,
            authorId: arjun.id,
            itemType: 'discussion',
            title: 'Sign convention tip for concave vs convex lenses',
            content: 'Always draw the incident ray from left to right and measure every distance from the optical centre O.',
          },
        ]);
      }

      const insertedPosts = await db
        .insert(communityPosts)
        .values([
          {
            authorId: ananya.id,
            postType: 'question',
            title: 'How do you remember when to take focal length f as negative vs positive in lens combinations?',
            content:
              'When two thin lenses (one convex, one concave) are kept in contact, I keep mixing up the signs during numericals. What checklist do you follow before substituting into 1/F = 1/f1 + 1/f2?',
            subject: 'Physics',
            classLevel: 'Class 12',
            board: 'Kerala State',
            likesCount: 14,
            isDemo: true,
          },
          {
            authorId: arjun.id,
            postType: 'resource',
            title: 'My 20-minute NCERT Organic Named Reactions revision strategy',
            content:
              'Instead of memorizing products blindly, group reactions by reagent type: Grignard, Aldol/Cannizzaro, and Electrophilic Substitution. Write only the reactive centre each evening.',
            subject: 'Chemistry',
            classLevel: 'Class 12',
            board: 'CBSE',
            likesCount: 21,
            isDemo: true,
          },
          {
            authorId: diya.id,
            postType: 'discussion',
            title: 'Best order to attempt ICSE Class 10 Mathematics Section A & B?',
            content:
              'I usually spend the first 15 minutes reading Section B choices carefully so I pick the chapters with zero calculation traps like Mensuration and GST.',
            subject: 'Mathematics',
            classLevel: 'Class 10',
            board: 'ICSE',
            likesCount: 11,
            isDemo: true,
          },
        ])
        .returning();

      if (insertedPosts[0]) {
        await db.insert(postReplies).values([
          {
            postId: insertedPosts[0].id,
            authorId: arjun.id,
            content:
              'Convex (converging) always has +f and concave (diverging) always has -f in air, regardless of object distance! Write f1 = +20 cm, f2 = -10 cm at the top before plugging into 1/F.',
            isHelpful: true,
          },
        ]);
      }

      const [deck] = await db
        .insert(flashcardDecks)
        .values({
          authorId: ananya.id,
          groupId: insertedGroups[0]?.id ?? null,
          title: 'Ray Optics & Wave Optics Core Formulas',
          subject: 'Physics',
          classLevel: 'Class 12',
          board: 'Kerala State',
          isPublic: true,
          isDemo: true,
        })
        .returning();

      if (deck) {
        await db.insert(flashcards).values([
          {
            deckId: deck.id,
            front: 'What is the Lens Maker Formula?',
            back: '1/f = (n21 - 1)(1/R1 - 1/R2), relating focal length to refractive index and radii of curvature.',
            hint: 'Involves refractive index and two radii of curvature.',
          },
          {
            deckId: deck.id,
            front: 'Condition for Total Internal Reflection (TIR)',
            back: '1. Light must travel from denser to rarer medium. 2. Angle of incidence i > critical angle ic.',
            hint: 'Think about medium density and critical angle.',
          },
          {
            deckId: deck.id,
            front: 'Relation between Power of a lens and Focal length',
            back: 'P = 1 / f (in metres). Unit is Dioptre (D).',
            hint: 'Measured in Dioptres.',
          },
        ]);
      }

      await db.insert(quizzes).values([
        {
          authorId: arjun.id,
          groupId: insertedGroups[0]?.id ?? null,
          title: 'Class 12 Physics & Chemistry Quick Diagnostic',
          subject: 'Physics',
          classLevel: 'Class 12',
          board: 'CBSE',
          timeLimitMins: 10,
          isPublic: true,
          isDemo: true,
          questions: [
            {
              id: 'q1',
              question: 'A convex lens of focal length 20 cm is placed in contact with a concave lens of focal length 40 cm. What is the net power?',
              options: ['+2.5 D', '-2.5 D', '+7.5 D', '+5.0 D'],
              correctIndex: 0,
              explanation: 'P1 = 1/0.2 = +5 D, P2 = -1/0.4 = -2.5 D. Net Power P = +5 - 2.5 = +2.5 D.',
            },
            {
              id: 'q2',
              question: 'In the nitration of benzene using conc. HNO3 and conc. H2SO4, which species acts as the attacking electrophile?',
              options: ['NO2-', 'NO2+', 'HSO4-', 'NO3-'],
              correctIndex: 1,
              explanation: 'Conc. H2SO4 protonates HNO3 to generate the nitronium ion (NO2+).',
            },
            {
              id: 'q3',
              question: 'Which SQL clause is used to filter grouped rows created by GROUP BY?',
              options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'],
              correctIndex: 2,
              explanation: 'WHERE filters individual rows before grouping; HAVING filters aggregated groups.',
            },
          ],
        },
      ]);

      seededDone = true;
    } catch (err) {
      console.error('Sample seeding error:', err);
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
}
