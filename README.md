# TuneCatch AI 🎵

TuneCatch AI คือระบบเว็บไซต์สำหรับระบุเพลงจากเสียงที่ได้ยินในสภาพแวดล้อม  
ผู้ใช้สามารถกดฟังเสียงผ่านไมโครโฟนของอุปกรณ์ และระบบจะวิเคราะห์เสียงด้วย AI  
เพื่อระบุชื่อเพลงและศิลปิน คล้ายกับแอปพลิเคชันอย่าง Shazam

โปรเจกต์นี้ถูกพัฒนาขึ้นเพื่อช่วยให้ผู้ใช้ โดยเฉพาะนักศึกษา  
สามารถค้นหาเพลงที่ได้ยินในชีวิตประจำวันได้รวดเร็วและสะดวกมากขึ้น

---

# Features

- 🎤 **Music Identification จากไมโครโฟน**  
  ผู้ใช้สามารถกดปุ่มฟังเสียง และระบบจะรับเสียงผ่านไมโครโฟนของอุปกรณ์

- 🤖 **AI วิเคราะห์เสียงเพลง**  
  ระบบจะวิเคราะห์สัญญาณเสียง และสร้าง audio fingerprint  
  เพื่อนำไปเปรียบเทียบกับฐานข้อมูลเพลง

- 🎵 **แสดงข้อมูลเพลง**  
  เมื่อระบบพบเพลงที่ตรงกัน จะแสดงชื่อเพลงและศิลปิน

- ⚠️ **Guardrail (ข้อจำกัดของระบบ)**  
  หากเสียงมี noise มาก หรือเสียงสั้นเกินไป  
  ระบบอาจไม่สามารถระบุเพลงได้อย่างถูกต้อง

- 💬 **Human-in-the-loop (ผู้ใช้ช่วยตรวจสอบผลลัพธ์)**  
  ผู้ใช้สามารถให้ feedback ได้ว่าผลลัพธ์ถูกต้องหรือไม่

---

## How to Run

1. เปิดเว็บไซต์ TuneCatch AI
2. กดปุ่ม **Start Listening**
3. อนุญาตให้เว็บไซต์ใช้ไมโครโฟน
4. ระบบจะเริ่มรับเสียงจากสภาพแวดล้อม
5. AI จะวิเคราะห์เสียงเพลง
6. ระบบจะแสดงชื่อเพลงและศิลปิน

---

# Team Contribution

โปรเจกต์นี้พัฒนาโดยทีมจำนวน 3 คน

### นายธนวัฒน์ สว่างศรี – Research & Project Concept 
- ศึกษาและค้นคว้าข้อมูลเกี่ยวกับระบบ Music Identification
- วิเคราะห์ปัญหาและกำหนดแนวคิดของโปรเจกต์
- ช่วยกำหนด workflow และขอบเขตของระบบ

### นายภูมิพัฒน์ คำหาญ – Documentation & Presentation
- จัดทำ Problem Statement ตาม requirement ของรายวิชา
- ออกแบบและจัดทำสไลด์สำหรับการนำเสนอ
- จัดโครงสร้างเนื้อหาการพรีเซนต์ เช่น Problem, Impact, Solution และ Demo Flow

### นายณัฐกฤต ศิริภาพ – Database & Web Development
- ออกแบบและพัฒนา database ของระบบ
- พัฒนาเว็บไซต์สำหรับระบบ TuneCatch AI
- ใช้แนวทาง vibe coding ในการพัฒนาและทดสอบระบบ
- ทดสอบและปรับปรุงการทำงานของเว็บไซต์

## 🚀 Quick Start

```bash
# Install dependencies
bun install

# Start development server
bun run dev

# Build for production
bun run build

# Start production server
bun start
```

Open [http://localhost:3000](http://localhost:3000) to see your application running.

## 🤖 Powered by Z.ai

This scaffold is optimized for use with [Z.ai](https://chat.z.ai) - your AI assistant for:

- **💻 Code Generation** - Generate components, pages, and features instantly
- **🎨 UI Development** - Create beautiful interfaces with AI assistance  
- **🔧 Bug Fixing** - Identify and resolve issues with intelligent suggestions
- **📝 Documentation** - Auto-generate comprehensive documentation
- **🚀 Optimization** - Performance improvements and best practices

Ready to build something amazing? Start chatting with Z.ai at [chat.z.ai](https://chat.z.ai) and experience the future of AI-powered development!

## 📁 Project Structure

```
src/
├── app/                 # Next.js App Router pages
├── components/          # Reusable React components
│   └── ui/             # shadcn/ui components
├── hooks/              # Custom React hooks
└── lib/                # Utility functions and configurations
```

## 🎨 Available Features & Components

This scaffold includes a comprehensive set of modern web development tools:

### 🧩 UI Components (shadcn/ui)
- **Layout**: Card, Separator, Aspect Ratio, Resizable Panels
- **Forms**: Input, Textarea, Select, Checkbox, Radio Group, Switch
- **Feedback**: Alert, Toast (Sonner), Progress, Skeleton
- **Navigation**: Breadcrumb, Menubar, Navigation Menu, Pagination
- **Overlay**: Dialog, Sheet, Popover, Tooltip, Hover Card
- **Data Display**: Badge, Avatar, Calendar

### 📊 Advanced Data Features
- **Tables**: Powerful data tables with sorting, filtering, pagination (TanStack Table)
- **Charts**: Beautiful visualizations with Recharts
- **Forms**: Type-safe forms with React Hook Form + Zod validation

### 🎨 Interactive Features
- **Animations**: Smooth micro-interactions with Framer Motion
- **Drag & Drop**: Modern drag-and-drop functionality with DND Kit
- **Theme Switching**: Built-in dark/light mode support

### 🔐 Backend Integration
- **Authentication**: Ready-to-use auth flows with NextAuth.js
- **Database**: Type-safe database operations with Prisma
- **API Client**: HTTP requests with Fetch + TanStack Query
- **State Management**: Simple and scalable with Zustand

### 🌍 Production Features
- **Internationalization**: Multi-language support with Next Intl
- **Image Optimization**: Automatic image processing with Sharp
- **Type Safety**: End-to-end TypeScript with Zod validation
- **Essential Hooks**: 100+ useful React hooks with ReactUse for common patterns

## 🤝 Get Started with Z.ai

1. **Clone this scaffold** to jumpstart your project
2. **Visit [chat.z.ai](https://chat.z.ai)** to access your AI coding assistant
3. **Start building** with intelligent code generation and assistance
4. **Deploy with confidence** using the production-ready setup

---

Built with ❤️ for the developer community. Supercharged by [Z.ai](https://chat.z.ai) 🚀
