"""Seed EventSphere with realistic colleges, categories, interests, users, events, and interactions."""
from datetime import timedelta
import os
from pathlib import Path
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.utils.text import slugify

from colleges.models import College
from events.models import Event, EventCategory
from registrations.models import Bookmark, EventInteraction, Registration
from users.models import Interest, Notification, OrganizerProfile, StudentProfile, User


COLLEGES_DATA = [
    {
        "name": "National Institute of Technology Hyderabad",
        "short_name": "NITH",
        "city": "Hyderabad",
        "state": "Telangana",
        "website": "https://nith-demo.edu",
        "description": "Premier engineering institute known for annual tech fests, AI research labs, and student hackathons.",
    },
    {
        "name": "Bengaluru Institute of Technology & Science",
        "short_name": "BITS-BLR",
        "city": "Bengaluru",
        "state": "Karnataka",
        "website": "https://bitsblr-demo.edu",
        "description": "Vibrant innovation campus located in India's startup capital with active coding and entrepreneurship clubs.",
    },
    {
        "name": "Madras School of Engineering & Design",
        "short_name": "MSED",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "website": "https://msed-demo.edu",
        "description": "Multidisciplinary university blending engineering excellence, robotics, and performing arts.",
    },
    {
        "name": "Deccan College of Computing & Management",
        "short_name": "DCCM",
        "city": "Pune",
        "state": "Maharashtra",
        "website": "https://dccm-demo.edu",
        "description": "Renowned for case competitions, cloud engineering bootcamps, and thriving cultural societies.",
    },
    {
        "name": "Western Coast Institute of Technology",
        "short_name": "WCIT",
        "city": "Mumbai",
        "state": "Maharashtra",
        "website": "https://wcit-demo.edu",
        "description": "Coastal campus hosting flagship national fests, fintech summits, and inter-college sports leagues.",
    },
    {
        "name": "Capital University of Science & Arts",
        "short_name": "CUSA",
        "city": "New Delhi",
        "state": "Delhi",
        "website": "https://cusa-demo.edu",
        "description": "Research-driven university promoting open source, cybersecurity, debate, and creative media.",
    },
]

INTERESTS_DATA = [
    ("Artificial Intelligence", "Machine learning, LLMs, deep learning, and generative AI."),
    ("Web Development", "Full-stack JavaScript, React, Django, APIs, and modern web architecture."),
    ("Cybersecurity", "Ethical hacking, CTFs, network defense, and application security."),
    ("Cloud & DevOps", "AWS, Docker, Kubernetes, CI/CD, and distributed systems."),
    ("Robotics & IoT", "Autonomous bots, embedded hardware, Arduino, and smart sensors."),
    ("Data Science", "Analytics, statistics, Python, Pandas, and data visualization."),
    ("Mobile Apps", "Flutter, React Native, Android, and iOS development."),
    ("UI/UX Design", "Figma, product design, prototyping, and user research."),
    ("Entrepreneurship", "Startups, pitch decks, venture capital, and product management."),
    ("Music & Dance", "Live bands, classical fusion, street dance, and DJ showcases."),
    ("Drama & Fine Arts", "Theatre, sketching, painting, and stage storytelling."),
    ("Sports & Fitness", "Football, cricket, badminton, esports, and athletics."),
    ("Finance & Consulting", "Case studies, equity research, fintech, and business strategy."),
    ("Photography & Film", "Cinematography, photo walks, editing, and short films."),
    ("Blockchain & Web3", "Smart contracts, decentralized apps, and cryptography."),
    ("Public Speaking", "MUNs, debates, keynote workshops, and leadership."),
]

CATEGORIES_DATA = [
    ("Hackathon", "Code2", "#4f46e5", "Intense 24-48 hour build sprints solving real-world problems."),
    ("Technical Workshop", "Cpu", "#0284c7", "Hands-on labs guided by industry engineers and faculty."),
    ("Coding Competition", "Terminal", "#7c3aed", "Algorithmic contests, debug battles, and CTF challenges."),
    ("Cultural Festival", "Music", "#db2777", "Music, dance, fashion, theatre, and campus celebrations."),
    ("Sports Event", "Trophy", "#059669", "Inter-college tournaments, marathons, and fitness challenges."),
    ("Management Event", "Briefcase", "#d97706", "Case competitions, B-plan pitches, and leadership summits."),
    ("Tech Fest", "Sparkles", "#2563eb", "Flagship multi-day science, robotics, and innovation festivals."),
    ("Seminar & Talk", "Mic", "#0d9488", "Fireside chats, career panels, and expert research talks."),
]

EVENTS_DATA = [
    # Hackathons
    {
        "title": "CodePulse National AI Hackathon 2027",
        "category": "Hackathon",
        "college": "BITS-BLR",
        "organizer_idx": 1,
        "days_from_now": 14,
        "deadline_days": 10,
        "duration_hours": 36,
        "venue": "Innovation Arena, Block C",
        "capacity": 240,
        "is_featured": True,
        "status": "approved",
        "entry_fee": 0,
        "tags": "artificial intelligence,machine learning,hackathon,llm,python,data science,genai",
        "palette": ("#312e81", "#6366f1", "#38bdf8"),
        "short_description": "A 36-hour national hackathon focused on building practical Generative AI and LLM applications for education, health, and sustainability.",
        "description": (
            "Join 240+ student builders from across India at CodePulse National AI Hackathon. "
            "Teams of 2-4 will architect, train, and ship working AI prototypes mentored by engineers from top tech companies. "
            "Tracks include Agentic AI, Healthcare Diagnostics, EdTech Copilots, and Climate Intelligence. "
            "Includes cloud credits, overnight meals, mentor clinics, and Rs 2.5 Lakh in total prizes."
        ),
    },
    {
        "title": "CyberShield 24-Hour Security Hackathon",
        "category": "Hackathon",
        "college": "CUSA",
        "organizer_idx": 0,
        "days_from_now": 22,
        "deadline_days": 18,
        "duration_hours": 24,
        "venue": "Turing Auditorium & Cyber Lab",
        "capacity": 150,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 150,
        "tags": "cybersecurity,ethical hacking,ctf,network security,cloud,privacy,hackathon",
        "palette": ("#0f172a", "#0ea5e9", "#22d3ee"),
        "short_description": "Defend cloud infrastructure, uncover web vulnerabilities, and build zero-trust tools in a high-energy 24-hour sprint.",
        "description": (
            "CyberShield brings together ethical hackers, blue-team defenders, and security engineers to tackle real-world threat simulations. "
            "Participants rotate between attack-defense labs and tool-building sprints covering OWASP Top 10, Kubernetes hardening, and phishing detection. "
            "Certificates and security internship fast-tracks awarded to the top 10 teams."
        ),
    },
    {
        "title": "FinHack: Next-Gen Web3 & Fintech Buildathon",
        "category": "Hackathon",
        "college": "WCIT",
        "organizer_idx": 3,
        "days_from_now": 31,
        "deadline_days": 25,
        "duration_hours": 30,
        "venue": "Harbor View Tech Center",
        "capacity": 120,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 200,
        "tags": "blockchain,web3,fintech,finance,smart contracts,web development,hackathon",
        "palette": ("#1e1b4b", "#7c3aed", "#a78bfa"),
        "short_description": "Reimagine student banking, transparent campus funding, and decentralized identity across 30 intense hours.",
        "description": (
            "Build high-trust financial tools and smart contract applications using modern APIs and Layer-2 networks. "
            "Workshops from fintech founders kick off day one, followed by architecture reviews and a live demo day in front of angel investors."
        ),
    },
    # Technical Workshops
    {
        "title": "Full-Stack React & Django REST Bootcamp",
        "category": "Technical Workshop",
        "college": "NITH",
        "organizer_idx": 0,
        "days_from_now": 8,
        "deadline_days": 5,
        "duration_hours": 6,
        "venue": "Seminar Hall 2, CS Building",
        "capacity": 110,
        "is_featured": True,
        "status": "approved",
        "entry_fee": 0,
        "tags": "web development,react,django,python,rest api,tailwind,full stack,mysql",
        "palette": ("#0c4a6e", "#0284c7", "#38bdf8"),
        "short_description": "Go from blank folder to deployed full-stack app with JWT auth, REST APIs, and responsive React dashboards in one day.",
        "description": (
            "A practical, code-along workshop designed for beginners and intermediate developers. "
            "Learn relational modeling in Django, building clean DRF serializers and permissions, connecting Axios interceptors, "
            "and styling crisp SaaS interfaces using Tailwind CSS. Bring your laptop with Python and Node.js installed."
        ),
    },
    {
        "title": "Applied Machine Learning & NLP Hands-On Lab",
        "category": "Technical Workshop",
        "college": "NITH",
        "organizer_idx": 0,
        "days_from_now": 16,
        "deadline_days": 12,
        "duration_hours": 5,
        "venue": "AI & Data Science Studio, Lab 4",
        "capacity": 90,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 100,
        "tags": "artificial intelligence,data science,nlp,scikit-learn,pandas,tfidf,python,machine learning",
        "palette": ("#1e3a8a", "#3b82f6", "#60a5fa"),
        "short_description": "Master TF-IDF vectorization, cosine similarity, recommendation systems, and evaluation metrics with real datasets.",
        "description": (
            "Build an end-to-end content-based recommendation engine from scratch using Pandas and Scikit-learn. "
            "Covers text preprocessing, feature engineering, similarity matrices, cold-start strategies, and deploying ML models inside Django APIs."
        ),
    },
    {
        "title": "Cloud Native, Docker & Kubernetes Workshop",
        "category": "Technical Workshop",
        "college": "DCCM",
        "organizer_idx": 2,
        "days_from_now": 19,
        "deadline_days": 15,
        "duration_hours": 6,
        "venue": "Cloud Innovation Lab, Floor 3",
        "capacity": 85,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 150,
        "tags": "cloud,devops,docker,kubernetes,aws,ci/cd,backend,deployment",
        "palette": ("#164e63", "#0891b2", "#22d3ee"),
        "short_description": "Containerize real microservices, write automated CI/CD pipelines, and orchestrate zero-downtime deployments.",
        "description": (
            "Stop saying 'it works on my machine.' This hands-on DevOps session guides you through multi-stage Dockerfiles, "
            "Docker Compose stacks, GitHub Actions workflows, and Kubernetes scaling fundamentals with live cloud sandbox labs."
        ),
    },
    {
        "title": "Product Design & Figma Systems Masterclass",
        "category": "Technical Workshop",
        "college": "MSED",
        "organizer_idx": 3,
        "days_from_now": 12,
        "deadline_days": 9,
        "duration_hours": 4,
        "venue": "Design Atelier, Wing B",
        "capacity": 70,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 0,
        "tags": "ui/ux design,figma,product design,prototyping,web development,design systems",
        "palette": ("#4c1d95", "#8b5cf6", "#c4b5fd"),
        "short_description": "Learn typography hierarchy, component tokens, responsive grids, and interactive prototyping in Figma.",
        "description": (
            "Craft interfaces that feel like modern SaaS products rather than basic templates. "
            "Includes live portfolio critiques, accessibility contrast workshops, and a mini design-system sprint."
        ),
    },
    {
        "title": "Autonomous Robotics & Arduino IoT Workshop",
        "category": "Technical Workshop",
        "college": "MSED",
        "organizer_idx": 3,
        "days_from_now": 26,
        "deadline_days": 20,
        "duration_hours": 7,
        "venue": "Mechatronics Hangar",
        "capacity": 60,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 250,
        "tags": "robotics,iot,arduino,sensors,embedded systems,hardware,automation",
        "palette": ("#064e3b", "#10b981", "#34d399"),
        "short_description": "Assemble, wire, and program a sensor-driven autonomous rover with real-time MQTT telemetry.",
        "description": (
            "Hardware kits provided in teams of two. Learn microcontroller programming, ultrasonic obstacle avoidance, "
            "motor driver control, and streaming live sensor data to a web dashboard."
        ),
    },
    # Coding Competitions
    {
        "title": "AlgoRush Inter-College Competitive Coding",
        "category": "Coding Competition",
        "college": "NITH",
        "organizer_idx": 0,
        "days_from_now": 10,
        "deadline_days": 8,
        "duration_hours": 3,
        "venue": "Central Computing Center",
        "capacity": 200,
        "is_featured": True,
        "status": "approved",
        "entry_fee": 0,
        "tags": "coding competition,algorithms,data structures,competitive programming,python,c++,java",
        "palette": ("#2e1065", "#6d28d9", "#a855f7"),
        "short_description": "Race through 7 escalating algorithmic puzzles in graphs, dynamic programming, and greedy optimization.",
        "description": (
            "Hosted on our high-throughput judge server, AlgoRush welcomes solo coders from first year to final year. "
            "Separate beginner and open divisions ensure fair competition, with live leaderboard updates and editorial walkthroughs afterward."
        ),
    },
    {
        "title": "Capture The Flag: ZeroDay Arena",
        "category": "Coding Competition",
        "college": "BITS-BLR",
        "organizer_idx": 1,
        "days_from_now": 24,
        "deadline_days": 20,
        "duration_hours": 6,
        "venue": "Security Lab 101 & Hybrid",
        "capacity": 160,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 50,
        "tags": "cybersecurity,ctf,cryptography,reverse engineering,web exploitation,coding competition",
        "palette": ("#111827", "#2563eb", "#60a5fa"),
        "short_description": "Crack cryptography, exploit sandboxed web challenges, and reverse engineer binaries in a jeopardy-style CTF.",
        "description": (
            "Form a squad of up to 3 players to conquer 25 handcrafted security challenges across Web, Pwn, Crypto, Forensics, and OSINT. "
            "Beginner hint tracks are unlocked halfway through the match."
        ),
    },
    {
        "title": "Flutter & Mobile App UI Speedrun",
        "category": "Coding Competition",
        "college": "DCCM",
        "organizer_idx": 2,
        "days_from_now": 29,
        "deadline_days": 23,
        "duration_hours": 4,
        "venue": "App Studio, Building D",
        "capacity": 80,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 0,
        "tags": "mobile apps,flutter,react native,ui/ux design,coding competition,android,ios",
        "palette": ("#172554", "#4f46e5", "#818cf8"),
        "short_description": "Convert a surprise product brief into a polished, responsive mobile prototype in 4 thrilling hours.",
        "description": (
            "Evaluated on visual craft, smooth navigation, clean architecture, and working API integration. "
            "Open to Flutter, React Native, Kotlin, and SwiftUI developers."
        ),
    },
    # Cultural Festivals
    {
        "title": "Tarang 2027: Annual Music & Cultural Fest",
        "category": "Cultural Festival",
        "college": "WCIT",
        "organizer_idx": 3,
        "days_from_now": 27,
        "deadline_days": 22,
        "duration_hours": 10,
        "venue": "Open Air Amphitheatre",
        "capacity": 500,
        "is_featured": True,
        "status": "approved",
        "entry_fee": 199,
        "tags": "cultural festival,music,dance,live bands,theatre,art,fashion,campus life",
        "palette": ("#831843", "#db2777", "#fb7185"),
        "short_description": "Our flagship celebration featuring Battle of the Bands, street dance showdowns, indie acoustic sets, and food alleys.",
        "description": (
            "Experience two electrifying days of creativity and rhythm at Tarang 2027. "
            "Witness 30+ college bands, choreo crews, stand-up comics, and visual artists take over the amphitheatre, "
            "culminating in a headline sunset concert."
        ),
    },
    {
        "title": "Rhythm & Beats: Inter-College Dance Face-Off",
        "category": "Cultural Festival",
        "college": "DCCM",
        "organizer_idx": 2,
        "days_from_now": 18,
        "deadline_days": 14,
        "duration_hours": 5,
        "venue": "Main Cultural Auditorium",
        "capacity": 300,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 99,
        "tags": "music,dance,cultural festival,hip hop,contemporary,performance,entertainment",
        "palette": ("#701a75", "#c026d3", "#f472b6"),
        "short_description": "High-octane solo and crew dance battles spanning hip-hop, contemporary, popping, and classical fusion.",
        "description": (
            "Judged by national choreographers, crews compete through elimination rounds and a live DJ cypher finale. "
            "Audience passes include backstage photo booths and refreshments."
        ),
    },
    {
        "title": "FrameCraft Short Film & Photography Showcase",
        "category": "Cultural Festival",
        "college": "CUSA",
        "organizer_idx": 0,
        "days_from_now": 35,
        "deadline_days": 28,
        "duration_hours": 4,
        "venue": "Media Screening Theatre",
        "capacity": 140,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 0,
        "tags": "photography,film,cinema,drama,fine arts,editing,storytelling,cultural festival",
        "palette": ("#3f3f46", "#e11d48", "#fb923c"),
        "short_description": "Red-carpet screening of student short films, photo essay gallery walk, and director Q&A sessions.",
        "description": (
            "Celebrate visual storytelling across documentary, thriller, and experimental categories. "
            "Includes a golden-hour campus photowalk and color-grading teardown led by indie filmmakers."
        ),
    },
    # Sports Events
    {
        "title": "Campus Premier League: 7-a-Side Football Cup",
        "category": "Sports Event",
        "college": "NITH",
        "organizer_idx": 0,
        "days_from_now": 15,
        "deadline_days": 11,
        "duration_hours": 8,
        "venue": "Floodlit Turf Ground",
        "capacity": 160,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 300,
        "tags": "sports,football,tournament,fitness,teamwork,athletics,inter-college",
        "palette": ("#064e3b", "#059669", "#34d399"),
        "short_description": "Fast-paced knockout 7-a-side turf football championship with trophy, golden boot, and team medals.",
        "description": (
            "16 college squads compete across group stages and floodlit knockout rounds. "
            "Certified referees, hydration stations, and physiotherapy support available throughout the tournament."
        ),
    },
    {
        "title": "Sunrise 5K Campus Run & Fitness Carnival",
        "category": "Sports Event",
        "college": "BITS-BLR",
        "organizer_idx": 1,
        "days_from_now": 21,
        "deadline_days": 17,
        "duration_hours": 3,
        "venue": "North Gate Track & Pavilion",
        "capacity": 350,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 0,
        "tags": "sports,fitness,running,marathon,health,wellness,community",
        "palette": ("#065f46", "#14b8a6", "#5eead4"),
        "short_description": "Run a scenic 5K loop around the botanical campus followed by Zumba, smoothie bars, and finisher medals.",
        "description": (
            "Open to beginners, casual joggers, and competitive runners alike. "
            "Timed race bibs, custom tees for the first 200 finishers, and free mobility cooldown clinics included."
        ),
    },
    # Management Events
    {
        "title": "VentureSpark Startup Pitch & B-Plan Summit",
        "category": "Management Event",
        "college": "BITS-BLR",
        "organizer_idx": 1,
        "days_from_now": 25,
        "deadline_days": 19,
        "duration_hours": 6,
        "venue": "Executive Seminar Hall",
        "capacity": 130,
        "is_featured": True,
        "status": "approved",
        "entry_fee": 100,
        "tags": "entrepreneurship,startups,pitch,finance,consulting,management,product management",
        "palette": ("#78350f", "#d97706", "#fbbf24"),
        "short_description": "Pitch your startup deck to seed investors, product leaders, and incubator mentors for non-dilutive grants.",
        "description": (
            "Whether you have a napkin sketch or early traction, VentureSpark helps you sharpen your business model, "
            "unit economics, and storytelling. Top 8 finalists win direct incubation interviews and Rs 1.5 Lakh in seed grants."
        ),
    },
    {
        "title": "StratCase National Business Case Challenge",
        "category": "Management Event",
        "college": "DCCM",
        "organizer_idx": 2,
        "days_from_now": 33,
        "deadline_days": 27,
        "duration_hours": 5,
        "venue": "Boardroom Complex, Block A",
        "capacity": 100,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 150,
        "tags": "management,finance,consulting,case study,strategy,public speaking,analytics",
        "palette": ("#7c2d12", "#ea580c", "#fdba74"),
        "short_description": "Solve a real growth-strategy dilemma for a consumer fintech brand and defend your roadmap before a CXO panel.",
        "description": (
            "Sharpen structured problem-solving, market sizing, and executive presentation skills. "
            "Preliminary deck submissions qualify top 12 teams for the live boardroom finale."
        ),
    },
    # Tech Fests
    {
        "title": "InnovateX 2027 Flagship Tech Fest",
        "category": "Tech Fest",
        "college": "MSED",
        "organizer_idx": 3,
        "days_from_now": 40,
        "deadline_days": 34,
        "duration_hours": 12,
        "venue": "Grand Expo Pavilion",
        "capacity": 600,
        "is_featured": True,
        "status": "approved",
        "entry_fee": 120,
        "tags": "tech fest,robotics,artificial intelligence,drone race,iot,web development,innovation",
        "palette": ("#1e3a8a", "#4f46e5", "#22d3ee"),
        "short_description": "Mega inter-college expo with robo-wars, drone obstacle races, AI project showcases, and startup stalls.",
        "description": (
            "Three thousand attendees, 40+ tech exhibits, live soldering zones, and keynote talks from engineering VPs. "
            "Single pass grants access to all expo arenas, maker showcases, and evening laser projections."
        ),
    },
    # Seminars & Talks
    {
        "title": "Careers in AI, Data Science & Cloud Fireside",
        "category": "Seminar & Talk",
        "college": "CUSA",
        "organizer_idx": 0,
        "days_from_now": 11,
        "deadline_days": 9,
        "duration_hours": 2,
        "venue": "Lecture Theatre 1",
        "capacity": 220,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 0,
        "tags": "artificial intelligence,data science,cloud,career,public speaking,seminar,internships",
        "palette": ("#134e4a", "#0d9488", "#2dd4bf"),
        "short_description": "Candid Q&A with alumni ML engineers and cloud architects on resumes, research portfolios, and breaking into big tech.",
        "description": (
            "Skip generic career slides. Hear real stories about internship preparation, building standout GitHub projects, "
            "and choosing between research, startups, and product engineering roles."
        ),
    },
    {
        "title": "Campus MUN & Global Policy Debate Forum",
        "category": "Seminar & Talk",
        "college": "WCIT",
        "organizer_idx": 3,
        "days_from_now": 37,
        "deadline_days": 30,
        "duration_hours": 6,
        "venue": "Senate Hall",
        "capacity": 120,
        "is_featured": False,
        "status": "approved",
        "entry_fee": 100,
        "tags": "public speaking,debate,mun,leadership,policy,communication,seminar",
        "palette": ("#312e81", "#0f766e", "#5eead4"),
        "short_description": "Sharpen diplomacy, rebuttal strategy, and persuasive speaking across AI ethics and climate policy committees.",
        "description": (
            "Beginner-friendly parliamentary and Model UN committees chaired by award-winning debaters. "
            "Delegate kits, lunch, and best-speaker awards included."
        ),
    },
    # Pending Approval Events (for Admin review workflow demonstration!)
    {
        "title": "Quantum Computing Foundations Colloquium",
        "category": "Seminar & Talk",
        "college": "BITS-BLR",
        "organizer_idx": 1,
        "days_from_now": 45,
        "deadline_days": 40,
        "duration_hours": 3,
        "venue": "Physics Seminar Hall",
        "capacity": 100,
        "is_featured": False,
        "status": "pending",
        "entry_fee": 0,
        "tags": "quantum computing,physics,artificial intelligence,algorithms,seminar",
        "palette": ("#0f172a", "#4338ca", "#818cf8"),
        "short_description": "Demystifying qubits, superposition, and Qiskit circuits with hands-on notebook demos.",
        "description": (
            "Submitted by the Physics & Computing Society for admin review. "
            "Introduces quantum algorithms (Grover's, Deutsch-Jozsa) and simulates simple circuits on real IBM cloud backends."
        ),
    },
    {
        "title": "Indie Acoustic Night & Open Mic",
        "category": "Cultural Festival",
        "college": "NITH",
        "organizer_idx": 0,
        "days_from_now": 28,
        "deadline_days": 24,
        "duration_hours": 4,
        "venue": "Student Courtyard",
        "capacity": 180,
        "is_featured": False,
        "status": "pending",
        "entry_fee": 0,
        "tags": "music,open mic,acoustic,poetry,cultural festival,community",
        "palette": ("#4c0519", "#be123c", "#fda4af"),
        "short_description": "Unplugged evenings featuring student vocalists, guitarists, poets, and storytellers under fairy lights.",
        "description": (
            "Pending campus safety approval. A relaxed outdoor showcase celebrating original songs, spoken word, and cozy vibes."
        ),
    },
    {
        "title": "Smart Campus IoT & Edge AI Challenge",
        "category": "Hackathon",
        "college": "DCCM",
        "organizer_idx": 2,
        "days_from_now": 48,
        "deadline_days": 42,
        "duration_hours": 24,
        "venue": "MakerSpace Building",
        "capacity": 90,
        "is_featured": False,
        "status": "pending",
        "entry_fee": 100,
        "tags": "iot,robotics,edge ai,raspberry pi,hackathon,sustainability",
        "palette": ("#064e3b", "#0d9488", "#67e8f9"),
        "short_description": "Prototype energy-saving and smart parking systems using Raspberry Pi, sensors, and lightweight ML models.",
        "description": (
            "Awaiting final budget sign-off by platform admin. Teams receive starter sensor kits and pitch working prototypes to campus facilities."
        ),
    },
]


def _generate_poster_svg(title, category, college_code, palette, date_label, city):
    """Create a sleek geometric SVG poster stored locally so images never break."""
    c1, c2, c3 = palette
    safe_title = (
        title.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
    # Wrap title cleanly into up to 3 lines
    words = safe_title.split()
    lines = []
    current = ""
    for w in words:
        if len(current) + len(w) + 1 <= 26:
            current = f"{current} {w}".strip()
        else:
            lines.append(current)
            current = w
    if current:
        lines.append(current)
    lines = lines[:3]

    text_elements = []
    start_y = 195 if len(lines) == 3 else 218
    for idx, line in enumerate(lines):
        y = start_y + idx * 44
        text_elements.append(
            f'<text x="48" y="{y}" font-family="Inter,Segoe UI,Arial,sans-serif" '
            f'font-size="34" font-weight="800" fill="#ffffff" letter-spacing="-0.5">{line}</text>'
        )
    title_svg = "\n  ".join(text_elements)

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="{c1}" />
      <stop offset="55%" stop-color="{c2}" />
      <stop offset="100%" stop-color="{c3}" />
    </linearGradient>
    <radialGradient id="glow1" cx="85%" cy="18%" r="55%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glow2" cx="15%" cy="95%" r="50%">
      <stop offset="0%" stop-color="{c3}" stop-opacity="0.45" />
      <stop offset="100%" stop-color="{c3}" stop-opacity="0" />
    </radialGradient>
    <pattern id="dots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#ffffff" fill-opacity="0.16" />
    </pattern>
  </defs>
  <rect width="800" height="450" fill="url(#bg)" />
  <rect width="800" height="450" fill="url(#dots)" />
  <rect width="800" height="450" fill="url(#glow1)" />
  <rect width="800" height="450" fill="url(#glow2)" />

  <!-- Decorative geometric shapes -->
  <circle cx="690" cy="110" r="115" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2" />
  <circle cx="690" cy="110" r="72" fill="#ffffff" fill-opacity="0.08" />
  <rect x="615" y="295" width="145" height="145" rx="28" transform="rotate(-14 685 365)" fill="#ffffff" fill-opacity="0.09" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.5" />
  <path d="M 520 450 L 800 220 L 800 450 Z" fill="#000000" fill-opacity="0.14" />

  <!-- Category pill -->
  <rect x="48" y="48" width="{max(130, len(category) * 10 + 36)}" height="36" rx="18" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1" />
  <text x="68" y="71" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="14" font-weight="700" fill="#ffffff" letter-spacing="0.4">{category.upper()}</text>

  <!-- Brand badge -->
  <text x="752" y="71" text-anchor="end" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="15" font-weight="700" fill="#ffffff" fill-opacity="0.82">EventSphere</text>

  <!-- Title -->
  {title_svg}

  <!-- Metadata footer bar -->
  <line x1="48" y1="358" x2="752" y2="358" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1" />
  <text x="48" y="395" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="17" font-weight="600" fill="#ffffff" fill-opacity="0.92">{college_code}  •  {city}</text>
  <text x="752" y="395" text-anchor="end" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="17" font-weight="700" fill="#ffffff">{date_label}</text>
</svg>'''


class Command(BaseCommand):
    help = "Seed EventSphere with realistic demo colleges, categories, users, 24 events, and ML interaction data."

    def handle(self, *args, **options):
        now = timezone.now()
        self.stdout.write(self.style.NOTICE("Seeding EventSphere database..."))

        # 1. Colleges
        colleges = {}
        for item in COLLEGES_DATA:
            college, _ = College.objects.update_or_create(
                name=item["name"],
                defaults=item,
            )
            colleges[item["short_name"]] = college

        # 2. Interests
        interests = {}
        for name, desc in INTERESTS_DATA:
            interest, _ = Interest.objects.update_or_create(
                name=name,
                defaults={"slug": slugify(name), "description": desc},
            )
            interests[name] = interest

        # 3. Categories
        categories = {}
        for name, icon, color, desc in CATEGORIES_DATA:
            cat, _ = EventCategory.objects.update_or_create(
                name=name,
                defaults={"slug": slugify(name), "icon": icon, "color": color, "description": desc},
            )
            categories[name] = cat

        # 4. Admin account
        admin_user, created = User.objects.get_or_create(
            email="admin@eventsphere.edu",
            defaults={
                "username": "admin@eventsphere.edu",
                "full_name": "Meera Nair",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "phone": "9800000001",
            },
        )
        if created:
            admin_user.set_password("Admin@123")
            admin_user.save()

        # 5. Organizers
        organizers_meta = [
            ("organizer.nith@eventsphere.edu", "Vikram Reddy", "NITH", "Tech & Innovation Society", "Faculty Coordinator"),
            ("organizer.bits@eventsphere.edu", "Priya Sharma", "BITS-BLR", "CodeCraft & Startup Cell", "Lead Organizer"),
            ("organizer.dccm@eventsphere.edu", "Siddharth Kulkarni", "DCCM", "Campus Events Council", "Events Director"),
            ("organizer.msed@eventsphere.edu", "Kavya Iyer", "MSED", "Cultural & Maker Guild", "Student Affairs Head"),
        ]
        organizers = []
        for email, full_name, code, org_name, desig in organizers_meta:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": email,
                    "full_name": full_name,
                    "role": User.Role.ORGANIZER,
                    "phone": "9800000010",
                },
            )
            if created:
                user.set_password("Organizer@123")
                user.save()
            OrganizerProfile.objects.update_or_create(
                user=user,
                defaults={
                    "college": colleges[code],
                    "organization_name": org_name,
                    "designation": desig,
                    "city": colleges[code].city,
                    "is_verified": True,
                    "bio": f"Official event team representing {org_name} at {colleges[code].name}.",
                },
            )
            organizers.append(user)

        # 6. Students with distinct interest clusters (great for verifying ML recommendations!)
        students_meta = [
            (
                "aarav@student.edu", "Aarav Verma", "NITH", "Computer Science", 3, "Hyderabad",
                ["Artificial Intelligence", "Data Science", "Web Development", "Cloud & DevOps"],
            ),
            (
                "diya@student.edu", "Diya Menon", "BITS-BLR", "Information Science", 2, "Bengaluru",
                ["UI/UX Design", "Web Development", "Entrepreneurship", "Mobile Apps"],
            ),
            (
                "rohan@student.edu", "Rohan Joshi", "DCCM", "Mechanical Engineering", 4, "Pune",
                ["Robotics & IoT", "Sports & Fitness", "Entrepreneurship", "Public Speaking"],
            ),
            (
                "ananya@student.edu", "Ananya Rao", "WCIT", "Economics & Media", 2, "Mumbai",
                ["Music & Dance", "Drama & Fine Arts", "Photography & Film", "Finance & Consulting"],
            ),
            (
                "karthik@student.edu", "Karthik Subramanian", "CUSA", "Cybersecurity", 3, "New Delhi",
                ["Cybersecurity", "Blockchain & Web3", "Cloud & DevOps", "Artificial Intelligence"],
            ),
        ]
        students = []
        for email, full_name, code, dept, year, city, interest_names in students_meta:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": email,
                    "full_name": full_name,
                    "role": User.Role.STUDENT,
                    "phone": "9800000099",
                },
            )
            if created:
                user.set_password("Student@123")
                user.save()
            profile, _ = StudentProfile.objects.update_or_create(
                user=user,
                defaults={
                    "college": colleges[code],
                    "department": dept,
                    "year_of_study": year,
                    "city": city,
                    "bio": f"{dept} student passionate about {', '.join(interest_names[:2])}.",
                },
            )
            profile.interests.set([interests[n] for n in interest_names if n in interests])
            students.append(user)

        # 7. Poster output directory (frontend/public/posters/)
        posters_dir = Path(__file__).resolve().parents[4] / "frontend" / "public" / "posters"
        os.makedirs(posters_dir, exist_ok=True)

        # 8. Events (24 total: 21 approved, 3 pending)
        created_events = []
        for idx, data in enumerate(EVENTS_DATA):
            college = colleges[data["college"]]
            event_dt = (now + timedelta(days=data["days_from_now"])).replace(hour=10, minute=0, second=0, microsecond=0)
            end_dt = event_dt + timedelta(hours=data["duration_hours"])
            deadline_dt = (now + timedelta(days=data["deadline_days"])).replace(hour=23, minute=59, second=0, microsecond=0)
            slug = slugify(data["title"])
            poster_filename = f"{slug}.svg"
            poster_path = posters_dir / poster_filename
            date_label = event_dt.strftime("%d %b %Y")
            poster_svg = _generate_poster_svg(
                data["title"],
                data["category"],
                data["college"],
                data["palette"],
                date_label,
                college.city,
            )
            poster_path.write_text(poster_svg, encoding="utf-8")

            event, _ = Event.objects.update_or_create(
                slug=slug,
                defaults={
                    "title": data["title"],
                    "short_description": data["short_description"],
                    "description": data["description"],
                    "category": categories[data["category"]],
                    "college": college,
                    "organizer": organizers[data["organizer_idx"]],
                    "poster_url": f"/posters/{poster_filename}",
                    "event_date": event_dt,
                    "end_date": end_dt,
                    "venue": data["venue"],
                    "city": college.city,
                    "registration_deadline": deadline_dt,
                    "capacity": data["capacity"],
                    "status": data["status"],
                    "is_featured": data["is_featured"],
                    "tags": data["tags"],
                    "entry_fee": data["entry_fee"],
                    "views_count": 45 + (idx * 17) % 210,
                    "approved_by": admin_user if data["status"] == "approved" else None,
                    "approved_at": now - timedelta(days=2) if data["status"] == "approved" else None,
                },
            )
            created_events.append(event)

        approved_events = [e for e in created_events if e.status == "approved"]

        # 9. Sample registrations, bookmarks & interactions for realistic trending & ML history
        reg_pairs = [
            # Aarav (AI / Web / Data)
            (0, "CodePulse National AI Hackathon 2027"),
            (0, "Full-Stack React & Django REST Bootcamp"),
            (0, "AlgoRush Inter-College Competitive Coding"),
            # Diya (Design / Web / Startups)
            (1, "Product Design & Figma Systems Masterclass"),
            (1, "VentureSpark Startup Pitch & B-Plan Summit"),
            (1, "CodePulse National AI Hackathon 2027"),
            # Rohan (Robotics / Sports / Startups)
            (2, "Autonomous Robotics & Arduino IoT Workshop"),
            (2, "Campus Premier League: 7-a-Side Football Cup"),
            (2, "VentureSpark Startup Pitch & B-Plan Summit"),
            # Ananya (Cultural / Film / Finance)
            (3, "Tarang 2027: Annual Music & Cultural Fest"),
            (3, "Rhythm & Beats: Inter-College Dance Face-Off"),
            (3, "FrameCraft Short Film & Photography Showcase"),
            # Karthik (Cyber / Cloud / AI)
            (4, "CyberShield 24-Hour Security Hackathon"),
            (4, "Capture The Flag: ZeroDay Arena"),
            (4, "Cloud Native, Docker & Kubernetes Workshop"),
            # Extra cross-registrations to populate trending counts
            (1, "InnovateX 2027 Flagship Tech Fest"),
            (2, "InnovateX 2027 Flagship Tech Fest"),
            (3, "InnovateX 2027 Flagship Tech Fest"),
            (4, "CodePulse National AI Hackathon 2027"),
            (0, "Tarang 2027: Annual Music & Cultural Fest"),
            (4, "Tarang 2027: Annual Music & Cultural Fest"),
            (2, "Full-Stack React & Django REST Bootcamp"),
            (3, "StratCase National Business Case Challenge"),
        ]
        events_by_title = {e.title: e for e in approved_events}
        for s_idx, title in reg_pairs:
            ev = events_by_title.get(title)
            if not ev:
                continue
            student = students[s_idx]
            Registration.objects.get_or_create(
                student=student,
                event=ev,
                defaults={"status": Registration.Status.REGISTERED},
            )
            EventInteraction.objects.get_or_create(
                student=student,
                event=ev,
                interaction_type=EventInteraction.InteractionType.REGISTER,
            )

        bookmark_pairs = [
            (0, "Applied Machine Learning & NLP Hands-On Lab"),
            (0, "Careers in AI, Data Science & Cloud Fireside"),
            (1, "Flutter & Mobile App UI Speedrun"),
            (2, "Sunrise 5K Campus Run & Fitness Carnival"),
            (3, "StratCase National Business Case Challenge"),
            (4, "FinHack: Next-Gen Web3 & Fintech Buildathon"),
        ]
        for s_idx, title in bookmark_pairs:
            ev = events_by_title.get(title)
            if not ev:
                continue
            student = students[s_idx]
            Bookmark.objects.get_or_create(student=student, event=ev)
            EventInteraction.objects.get_or_create(
                student=student,
                event=ev,
                interaction_type=EventInteraction.InteractionType.BOOKMARK,
            )

        # Sample notifications
        if not Notification.objects.exists():
            Notification.objects.create(
                user=students[0],
                title="Registration Confirmed",
                message="You are registered for CodePulse National AI Hackathon 2027.",
                notification_type=Notification.NotificationType.REGISTRATION,
                link="/my-registrations",
            )
            Notification.objects.create(
                user=admin_user,
                title="3 Events Awaiting Approval",
                message="New organizer submissions are ready for review in your admin queue.",
                notification_type=Notification.NotificationType.INFO,
                link="/admin-dashboard",
            )
            Notification.objects.create(
                user=organizers[0],
                title="Event Approved",
                message="Full-Stack React & Django REST Bootcamp is now live for students!",
                notification_type=Notification.NotificationType.EVENT_APPROVED,
                link="/organizer-dashboard",
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(colleges)} colleges, {len(categories)} categories, "
                f"{len(interests)} interests, {len(students)} students, "
                f"{len(organizers)} organizers, and {len(created_events)} events "
                f"({len(approved_events)} approved, {len(created_events) - len(approved_events)} pending)."
            )
        )
