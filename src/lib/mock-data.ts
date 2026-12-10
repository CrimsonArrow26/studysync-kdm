export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  short_description: string;
  thumbnail_url: string;
  price: number; // in paise
  drive_link: string;
  is_published: boolean;
  category: string;
  created_at: string;
  curriculum: { title: string; lessons: string[] }[];
  highlights: string[];
}

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  status: string;
  enrolled_at: string;
}

export const mockCourses: Course[] = [
  {
    id: "1",
    title: "Full-Stack Web Development with React & Node.js",
    slug: "fullstack-react-nodejs",
    description: "Master modern web development from scratch. Learn React for building dynamic frontends, Node.js for powerful backends, and deploy production-ready applications. This comprehensive course covers everything from HTML/CSS fundamentals to advanced topics like authentication, database design, and CI/CD pipelines.",
    short_description: "Build production-ready web apps with React, Node.js, and modern tooling.",
    thumbnail_url: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=600&h=400&fit=crop",
    price: 99900,
    drive_link: "https://drive.google.com/example1",
    is_published: true,
    category: "Web Development",
    created_at: "2026-01-15",
    curriculum: [
      { title: "Getting Started", lessons: ["Course Overview", "Setting Up Your Environment", "Your First React App"] },
      { title: "React Fundamentals", lessons: ["Components & JSX", "State & Props", "Event Handling", "Hooks Deep Dive"] },
      { title: "Backend with Node.js", lessons: ["Express Basics", "REST API Design", "Database Integration", "Authentication"] },
      { title: "Deployment", lessons: ["Docker Basics", "CI/CD Pipeline", "Cloud Deployment"] },
    ],
    highlights: ["Build 5+ real-world projects", "Lifetime access to course materials", "Certificate of completion", "Community Discord access"],
  },
  {
    id: "2",
    title: "Data Science & Machine Learning with Python",
    slug: "data-science-python",
    description: "Dive into the world of data science and machine learning. Learn Python, pandas, scikit-learn, and TensorFlow to analyze data, build predictive models, and create intelligent applications.",
    short_description: "Learn Python, ML, and AI to analyze data and build smart applications.",
    thumbnail_url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=400&fit=crop",
    price: 149900,
    drive_link: "https://drive.google.com/example2",
    is_published: true,
    category: "Data Science",
    created_at: "2026-02-01",
    curriculum: [
      { title: "Python Foundations", lessons: ["Python Basics", "Data Structures", "NumPy & Pandas"] },
      { title: "Data Analysis", lessons: ["Exploratory Data Analysis", "Data Visualization", "Statistical Methods"] },
      { title: "Machine Learning", lessons: ["Supervised Learning", "Unsupervised Learning", "Model Evaluation"] },
      { title: "Deep Learning", lessons: ["Neural Networks", "TensorFlow Basics", "Computer Vision Project"] },
    ],
    highlights: ["10+ hands-on projects", "Real-world datasets", "Portfolio-ready case studies", "Job interview preparation"],
  },
  {
    id: "3",
    title: "UI/UX Design Masterclass — Figma to Production",
    slug: "uiux-design-figma",
    description: "Learn professional UI/UX design from research to high-fidelity prototypes. Master Figma, design systems, user research, and accessibility to create beautiful, user-centered digital products.",
    short_description: "Design stunning interfaces with Figma, design systems, and UX best practices.",
    thumbnail_url: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=600&h=400&fit=crop",
    price: 79900,
    drive_link: "https://drive.google.com/example3",
    is_published: true,
    category: "Design",
    created_at: "2026-02-10",
    curriculum: [
      { title: "Design Fundamentals", lessons: ["Typography", "Color Theory", "Layout & Grid Systems"] },
      { title: "UX Research", lessons: ["User Interviews", "Personas & Journey Maps", "Usability Testing"] },
      { title: "Figma Mastery", lessons: ["Components & Variants", "Auto Layout", "Prototyping & Animations"] },
      { title: "Design Systems", lessons: ["Building a Design System", "Documentation", "Handoff to Developers"] },
    ],
    highlights: ["Design 3 complete apps", "Figma source files included", "Industry-standard workflows", "Portfolio review session"],
  },
  {
    id: "4",
    title: "DevOps & Cloud Engineering with AWS",
    slug: "devops-aws",
    description: "Become a DevOps engineer with hands-on AWS experience. Learn Docker, Kubernetes, Terraform, CI/CD, monitoring, and cloud architecture patterns used by top tech companies.",
    short_description: "Master Docker, Kubernetes, Terraform, and AWS cloud infrastructure.",
    thumbnail_url: "https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=600&h=400&fit=crop",
    price: 129900,
    drive_link: "https://drive.google.com/example4",
    is_published: true,
    category: "DevOps",
    created_at: "2026-02-20",
    curriculum: [
      { title: "Linux & Networking", lessons: ["Linux Essentials", "Networking Fundamentals", "Shell Scripting"] },
      { title: "Containers", lessons: ["Docker Deep Dive", "Docker Compose", "Container Security"] },
      { title: "Orchestration", lessons: ["Kubernetes Architecture", "Deployments & Services", "Helm Charts"] },
      { title: "AWS & IaC", lessons: ["AWS Core Services", "Terraform", "CI/CD with GitHub Actions"] },
    ],
    highlights: ["AWS Free Tier labs", "Real infrastructure projects", "Exam preparation tips", "Resume building guide"],
  },
  {
    id: "5",
    title: "Mobile App Development with React Native",
    slug: "mobile-react-native",
    description: "Build cross-platform mobile apps for iOS and Android using React Native. Learn navigation, state management, native modules, and app store deployment.",
    short_description: "Create iOS & Android apps with React Native and ship to app stores.",
    thumbnail_url: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600&h=400&fit=crop",
    price: 109900,
    drive_link: "https://drive.google.com/example5",
    is_published: true,
    category: "Mobile Development",
    created_at: "2026-03-01",
    curriculum: [
      { title: "React Native Basics", lessons: ["Setup & Expo", "Core Components", "Styling & Flexbox"] },
      { title: "Navigation & State", lessons: ["React Navigation", "Redux Toolkit", "Async Storage"] },
      { title: "Native Features", lessons: ["Camera & Gallery", "Maps & Location", "Push Notifications"] },
      { title: "Deployment", lessons: ["App Store Guidelines", "Building for Production", "OTA Updates"] },
    ],
    highlights: ["Build 4 complete apps", "Both iOS & Android", "App store publishing guide", "Ongoing updates"],
  },
  {
    id: "6",
    title: "Cybersecurity Fundamentals & Ethical Hacking",
    slug: "cybersecurity-ethical-hacking",
    description: "Learn cybersecurity from the ground up. Understand network security, penetration testing, cryptography, and ethical hacking techniques used by security professionals.",
    short_description: "Learn network security, pen testing, and ethical hacking from scratch.",
    thumbnail_url: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=600&h=400&fit=crop",
    price: 119900,
    drive_link: "https://drive.google.com/example6",
    is_published: true,
    category: "Cybersecurity",
    created_at: "2026-03-01",
    curriculum: [
      { title: "Security Foundations", lessons: ["CIA Triad", "Network Protocols", "Threat Landscape"] },
      { title: "Offensive Security", lessons: ["Reconnaissance", "Vulnerability Scanning", "Exploitation"] },
      { title: "Defensive Security", lessons: ["Firewalls & IDS", "Incident Response", "Log Analysis"] },
      { title: "Cryptography", lessons: ["Encryption Algorithms", "PKI & Certificates", "Secure Communications"] },
    ],
    highlights: ["Hands-on CTF challenges", "Virtual lab environment", "Industry certifications prep", "Bug bounty guidance"],
  },
];

export const mockEnrollments: Enrollment[] = [
  {
    id: "e1",
    user_id: "user1",
    course_id: "1",
    status: "active",
    enrolled_at: "2026-02-20",
  },
  {
    id: "e2",
    user_id: "user1",
    course_id: "3",
    status: "active",
    enrolled_at: "2026-02-25",
  },
];

export function formatPrice(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export function formatRevenue(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}
