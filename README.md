# Sistem Pelaporan Kepolisian

Sistem pelaporan kepolisian modern yang memungkinkan warga melaporkan kejahatan secara online dengan aman dan terpercaya. Dibangun dengan teknologi web modern untuk memberikan pengalaman yang optimal.

## 🚀 Fitur Utama

### Untuk Warga
- **Laporan Online**: Laporkan kejahatan dengan mudah melalui formulir yang user-friendly
- **Upload Bukti**: Upload foto, video, atau dokumen sebagai bukti
- **Laporan Anonim**: Pilihan untuk melaporkan tanpa mengungkapkan identitas
- **Tracking Real-time**: Pantau status laporan dari awal hingga selesai
- **Responsive Design**: Akses dari smartphone, tablet, atau komputer
- **Keamanan Data**: Data terlindungi dengan enkripsi tingkat tinggi

### Untuk Petugas Polisi
- **Dashboard Admin**: Panel kontrol lengkap untuk mengelola laporan
- **Manajemen Laporan**: Lihat, filter, dan kelola semua laporan masuk
- **Penugasan Petugas**: Tugaskan laporan kepada petugas tertentu
- **Catatan Investigasi**: Tambahkan catatan dan update status
- **Analitik**: Statistik dan tren pelaporan
- **Notifikasi Real-time**: Update langsung saat ada laporan baru

## 🛠️ Teknologi yang Digunakan

### Backend
- **Node.js** - Runtime JavaScript
- **Express.js** - Web framework
- **MongoDB** - Database NoSQL
- **Mongoose** - ODM untuk MongoDB
- **JWT** - Authentication
- **Socket.io** - Real-time communication
- **Multer** - File upload handling
- **Bcrypt** - Password hashing

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling dengan Flexbox/Grid
- **JavaScript ES6+** - Modern JavaScript
- **Chart.js** - Data visualization
- **Font Awesome** - Icons
- **Google Fonts** - Typography

### Security
- **Helmet** - Security headers
- **CORS** - Cross-origin resource sharing
- **Rate Limiting** - API rate limiting
- **Input Validation** - Data validation
- **File Type Validation** - Secure file uploads

## 📦 Instalasi

### Prerequisites
- Node.js (v14 atau lebih baru)
- MongoDB (v4.4 atau lebih baru)
- npm atau yarn

### Langkah-langkah Instalasi

1. **Clone repository**
   ```bash
   git clone <repository-url>
   cd police-reporting-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment variables**
   ```bash
   cp config.env .env
   # Edit .env file dengan konfigurasi yang sesuai
   ```

4. **Setup database**
   ```bash
   # Pastikan MongoDB berjalan
   mongod
   ```

5. **Create uploads directory**
   ```bash
   mkdir -p uploads/evidence
   ```

6. **Start server**
   ```bash
   npm start
   # atau untuk development
   npm run dev
   ```

7. **Akses aplikasi**
   - Website: http://localhost:3000
   - Admin Dashboard: http://localhost:3000/admin.html

## 🔧 Konfigurasi

### Environment Variables
```env
# Database
MONGODB_URI=mongodb://localhost:27017/police_reports

# JWT
JWT_SECRET=your-super-secret-jwt-key

# Server
PORT=3000
NODE_ENV=development

# Email (Optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

### Database Schema

#### Users Collection
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  phone: String,
  role: String (citizen|police|admin),
  badgeNumber: String (for police),
  department: String (for police),
  isActive: Boolean,
  lastLogin: Date
}
```

#### Reports Collection
```javascript
{
  reportId: String (unique),
  reporter: ObjectId (ref: User),
  title: String,
  description: String,
  category: String,
  priority: String,
  status: String,
  location: {
    address: String,
    coordinates: {lat: Number, lng: Number},
    city: String,
    district: String
  },
  incidentDate: Date,
  evidence: [File],
  assignedOfficer: ObjectId (ref: User),
  investigationNotes: [Note],
  isAnonymous: Boolean,
  contactInfo: {email: String, phone: String}
}
```

## 📱 Penggunaan

### Untuk Warga
1. **Daftar/Login**: Buat akun atau login ke sistem
2. **Laporkan**: Isi formulir laporan dengan detail kejadian
3. **Upload Bukti**: Tambahkan foto, video, atau dokumen
4. **Tracking**: Pantau status laporan dengan ID yang diberikan

### Untuk Petugas
1. **Login Admin**: Akses dashboard admin
2. **Kelola Laporan**: Lihat dan filter laporan masuk
3. **Tugaskan Petugas**: Assign laporan kepada petugas tertentu
4. **Update Status**: Ubah status dan tambahkan catatan
5. **Analitik**: Lihat statistik dan tren pelaporan

## 🔒 Keamanan

- **Authentication**: JWT-based authentication
- **Authorization**: Role-based access control
- **Data Encryption**: Password hashing dengan bcrypt
- **File Security**: Validasi tipe dan ukuran file
- **Rate Limiting**: Perlindungan dari spam
- **Input Validation**: Sanitasi input pengguna
- **CORS**: Konfigurasi cross-origin yang aman

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - Daftar akun baru
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Reports
- `POST /api/reports` - Buat laporan baru
- `GET /api/reports/my-reports` - Get user's reports
- `GET /api/reports/:id` - Get report detail
- `PATCH /api/reports/:id/status` - Update status

### Admin
- `GET /api/admin/reports` - Get all reports
- `GET /api/admin/dashboard` - Dashboard data
- `GET /api/admin/officers` - Get officers
- `PATCH /api/admin/reports/:id/assign` - Assign officer

## 🚀 Deployment

### Production Setup
1. **Environment**: Set `NODE_ENV=production`
2. **Database**: Gunakan MongoDB Atlas atau server production
3. **Security**: Ganti JWT_SECRET dengan key yang kuat
4. **SSL**: Setup HTTPS untuk keamanan
5. **Monitoring**: Setup logging dan monitoring

### Docker Deployment
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Kontribusi

1. Fork repository
2. Buat feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Buat Pull Request

## 📝 Lisensi

Distributed under the MIT License. See `LICENSE` for more information.

## 📞 Kontak

- **Email**: support@laporanpolisi.com
- **Phone**: +62-xxx-xxxx-xxxx
- **Website**: https://laporanpolisi.com

## 🙏 Acknowledgments

- Tim pengembang sistem pelaporan kepolisian
- Komunitas open source
- Petugas kepolisian yang memberikan feedback
- Warga yang menggunakan sistem ini

---

**Sistem Pelaporan Kepolisian** - Membuat pelaporan kejahatan lebih mudah, aman, dan efisien.
