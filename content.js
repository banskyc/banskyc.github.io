// 在这里修改主页内容。修改后保存并刷新浏览器即可，无需安装或构建。
// 文字请放在引号内；新增论文、经历、项目时，复制对应数组中的一个对象。
window.siteContent = {
  name: "Le Cheng",
  affiliation: "The Hong Kong University of Science and Technology (Guangzhou)",
  shortAffiliation: "HKUST(GZ)",
  location: "Guangzhou, China",
  email: "lcheng916@connect.hkust-gz.edu.cn",
  portrait: "assets/portrait.jpg",
  // 优先采用你在本次对话中提供的 Scholar 地址，而非旧简历中的地址。
  scholar: "https://scholar.google.com/citations?user=pA1p4VkAAAAJ&hl=zh-CN",
  github: "https://github.com/banskyc",
  // 留空时不显示 CV 入口。
  cv: "",
  // bio 支持链接、加粗等简单 HTML；其他字段使用纯文本。
  bio: [
    "I am a Ph.D. student in AI Thrust, Information Hub at <a href='https://www.hkust-gz.edu.cn/' target='_blank' rel='noopener noreferrer'>HKUST(GZ)</a>, supervised by <a href='https://www.hkust-gz.edu.cn/zh/people/%E9%99%88%E9%9B%B7/' target='_blank' rel='noopener noreferrer'>Prof. Lei Chen</a>. Previously, I received my master’s and bachelor’s degrees from South China Normal University, where I was supervised by <a href='http://www.shuangyin.li/' target='_blank' rel='noopener noreferrer'>Prof. Shuangyin Li</a> during my master’s studies."
  ],
  researchSummary: "My current research focuses on knowledge conflicts and multi-agent system optimization. My long-term research interests include retrieval-augmented generation (RAG), data augmentation, and intelligent question-answering systems.",
  // 清空 news 数组即可隐藏 News 区块。
  news: [
    { date: "2025/09", text: "Started my Ph.D. at HKUST(GZ)." },
    { date: "2024/08", text: "DiffusPoll was published in Findings of ACL 2024." }
  ],
  publications: [
    {
      title: "DiffusPoll: Conditional Text Diffusion Model for Poll Generation",
      image: "assets/diffuspoll.png",
      imageAlt: "DiffusPoll framework: diffusion training, attribute extraction, and diffusion inference (Figure 2).",
      authors: ["Le Cheng", "Shuangyin Li"],
      venue: "Findings of ACL 2024",
      year: "2024",
      description: "A conditional text diffusion framework for generating diverse poll options from social media contexts, with attention to minority opinions.",
      paper: "https://aclanthology.org/2024.findings-acl.54/",
      pdf: "https://aclanthology.org/2024.findings-acl.54.pdf",
      // 确认后可填写代码仓库链接；空字符串不会显示按钮。
      code: "",
      bibtex: "@inproceedings{cheng-li-2024-diffuspoll,\n  title = {DiffusPoll: Conditional Text Diffusion Model for Poll Generation},\n  author = {Cheng, Le and Li, Shuangyin},\n  booktitle = {Findings of the Association for Computational Linguistics: ACL 2024},\n  year = {2024},\n  pages = {925--935},\n  publisher = {Association for Computational Linguistics},\n  doi = {10.18653/v1/2024.findings-acl.54},\n  url = {https://aclanthology.org/2024.findings-acl.54/}\n}"
    }
  ],
  experience: [
    { dates: "2025 — Present", title: "PhD in Artificial Intelligence", institution: "HKUST (Guangzhou)", detail: "AI Thrust · Supervisor: Prof. Lei Chen", current: true },
    { institution: "HKUST (Guangzhou)", title: "Visiting Student", dates: "Jun 2024 – Jun 2025", detail: "DSA Thrust · Supervisor: Prof. Lei Chen" },
    { dates: "2022 — 2025", title: "MEng in Artificial Intelligence", institution: "South China Normal University", detail: "School of Computer Science · Supervisor: Prof. Shuangyin Li" },
    { dates: "2018 — 2022", title: "BEng in Computer Science and Technology", institution: "South China Normal University", detail: "School of Computer Science" }
  ],
  // 所属部门按用户提供的中文名称翻译，非经核实的官方英文译名。
  // 微众：仅显示科技及智能事业群。
  // 华为：2012实验室（大模型数据技术实验室）。HKUST(GZ) RA：DSA。
  // 按开始时间倒序排列。
  internships: [
    { institution: "Huawei", logo: "assets/logos/huawei.svg", title: "Intern", dates: "Jul 2026 – Present", detail: "2012 Laboratories · Large Model Data Technology Laboratory" },
    { institution: "HKUST (Guangzhou)", logo: "assets/logos/hkust.svg", title: "Research Assistant", dates: "Jul – Aug 2025", detail: "DSA Thrust, Information Hub" },
    { institution: "WeBank", logo: "assets/logos/webank.svg", title: "Intern", dates: "Mar – Aug 2025", detail: "Technology and Intelligence Business Group" }
  ],
  projects: [
    { label: "MULTI-AGENT SYSTEMS", title: "Digital Employee Incubation Platform", description: "An in-house harness and multi-agent framework help FDE teams build digital employees for enterprise-scale workflows. Work with Huawei and leading e-commerce partners is in the pilot stage.", tags: ["Multi-Agent Systems", "FDE", "E-commerce"], url: "" },
    { label: "AI AGENTS", title: "Campus Agents", description: "AI agents for university workflows, including information extraction and verification for long documents, finance processes, and academic affairs reviews.", tags: ["RAG", "Document Understanding", "Agent Applications"], url: "" },
    { label: "APPLIED LANGUAGE MODELS", title: "Intelligent Operations & Maintenance", description: "Script classification and log analysis using large language models and retrieval-augmented generation. Work with the HKUST & WeBank Joint Laboratory.", tags: ["Code LLMs", "Retrieval", "Log Analysis"], url: "" }
  ],
  // 英文名称来自简历；仅展示专利号和标题，不标注授权状态。
  patents: [
    { number: "CN119441484A", title: "A Script Classification Method, Device, and Electronic Equipment" },
    { number: "CN119886305A", title: "A Method and Device for Constructing and Using an Operation and Maintenance Knowledge Base" },
    { number: "CN117875306A", title: "A Training and Recognition Method, System, Device, and Medium for Semantic Sentence Models" }
  ],
  activities: [
    { role: "Volunteer", name: "VLDB 2024", institution: "", dates: "Aug 2024" },
    { role: "TA", name: "DSAA2011 — Machine Learning", institution: "HKUST-GZ", dates: "Spring 2026; Fall 2026" },
    { role: "Nominee", name: "INFO Best TA", institution: "HKUST-GZ", dates: "2025–26" }
  ]
};
