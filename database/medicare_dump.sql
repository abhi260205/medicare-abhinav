-- MySQL dump 10.13  Distrib 5.7.24, for osx11.1 (x86_64)
--
-- Host: localhost    Database: medicare
-- ------------------------------------------------------
-- Server version	9.6.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `appointments`
--

DROP TABLE IF EXISTS `appointments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `appointments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `patient_id` int NOT NULL,
  `doctor_id` int NOT NULL,
  `appointment_date` date NOT NULL,
  `slot_time` time NOT NULL,
  `reason` text,
  `status` enum('CONFIRMED','COMPLETED','CANCELLED','NO_SHOW') NOT NULL DEFAULT 'CONFIRMED',
  `active_slot_key` varchar(64) GENERATED ALWAYS AS ((case when (`status` <> _utf8mb4'CANCELLED') then concat(`doctor_id`,_utf8mb4'_',date_format(`appointment_date`,_utf8mb3'%Y-%m-%d'),_utf8mb4'_',time_format(`slot_time`,_utf8mb3'%H:%i:%s')) else NULL end)) STORED,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_active_doctor_slot` (`active_slot_key`),
  KEY `idx_appointments_doctor_date` (`doctor_id`,`appointment_date`),
  KEY `idx_appointments_patient` (`patient_id`),
  CONSTRAINT `appointments_ibfk_1` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `appointments_ibfk_2` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `appointments`
--

LOCK TABLES `appointments` WRITE;
/*!40000 ALTER TABLE `appointments` DISABLE KEYS */;
INSERT INTO `appointments` (`id`, `patient_id`, `doctor_id`, `appointment_date`, `slot_time`, `reason`, `status`, `created_at`) VALUES (1,1,1,'2026-12-03','10:00:00','Chest discomfort & BP check','COMPLETED','2026-12-08 07:39:47'),(2,2,5,'2026-12-04','11:00:00','High fever & body ache','COMPLETED','2026-12-08 07:39:47'),(3,3,1,'2026-12-05','14:00:00','Routine cardiac follow-up','COMPLETED','2026-12-08 07:39:47'),(4,4,2,'2026-12-06','15:00:00','Skin rash & itching','COMPLETED','2026-12-08 07:39:47'),(5,5,4,'2026-12-07','10:30:00','Knee pain after running','CANCELLED','2026-12-08 07:39:47'),(6,1,5,'2026-12-07','12:00:00','Seasonal cold and cough','COMPLETED','2026-12-08 07:39:47'),(7,2,1,'2026-12-08','10:00:00','Blood pressure review','CONFIRMED','2026-12-08 07:39:47'),(8,1,1,'2026-12-08','10:30:00','ECG & follow-up checkup','CONFIRMED','2026-12-08 07:39:47'),(9,3,1,'2026-12-08','11:00:00','Palpitations','CONFIRMED','2026-12-08 07:39:47'),(10,4,1,'2026-12-08','11:30:00','Lab report review','CONFIRMED','2026-12-08 07:39:47'),(11,5,5,'2026-12-08','14:30:00','Mild fever since yesterday','CONFIRMED','2026-12-08 07:39:47'),(12,1,2,'2026-12-10','11:00:00','Dermatology consultation','CONFIRMED','2026-12-08 07:39:47');
/*!40000 ALTER TABLE `appointments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `doctors`
--

DROP TABLE IF EXISTS `doctors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `doctors` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `specialization` varchar(100) NOT NULL,
  `qualifications` varchar(200) NOT NULL,
  `experience_years` int NOT NULL DEFAULT '0',
  `consultation_fee` decimal(10,2) NOT NULL DEFAULT '500.00',
  `rating` decimal(2,1) NOT NULL DEFAULT '4.5',
  `bio` text,
  `timings` json NOT NULL,
  `is_available` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `idx_doctors_specialization` (`specialization`),
  KEY `idx_doctors_available` (`is_available`),
  CONSTRAINT `doctors_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `doctors`
--

LOCK TABLES `doctors` WRITE;
/*!40000 ALTER TABLE `doctors` DISABLE KEYS */;
INSERT INTO `doctors` VALUES (1,2,'Cardiologist','MBBS, MD (Cardiology)',14,800.00,4.9,'Senior interventional cardiologist specializing in preventive heart care, hypertension, and ECG diagnostics.','{\"end\": \"17:00\", \"start\": \"09:00\", \"off_days\": [0], \"slot_minutes\": 30}',1),(2,3,'Dermatologist','MBBS, DDVL',9,600.00,4.7,'Clinical dermatologist treating acne, eczema, allergies, and skin rejuvenation.','{\"end\": \"18:00\", \"start\": \"10:00\", \"off_days\": [0], \"slot_minutes\": 30}',1),(3,4,'Pediatrician','MBBS, MD (Pediatrics)',12,700.00,4.8,'Dedicated child specialist for newborn care, vaccinations, and pediatric nutrition.','{\"end\": \"16:00\", \"start\": \"09:00\", \"off_days\": [0], \"slot_minutes\": 30}',1),(4,5,'Orthopedic','MBBS, MS (Ortho)',11,900.00,4.6,'Joint replacement and sports injury specialist focusing on knee, spine, and fracture care.','{\"end\": \"17:00\", \"start\": \"10:00\", \"off_days\": [0], \"slot_minutes\": 30}',1),(5,6,'General Physician','MBBS, DNB (Med)',7,500.00,4.8,'Primary care physician for fever, infections, diabetes, and routine health checkups.','{\"end\": \"18:00\", \"start\": \"09:00\", \"off_days\": [0], \"slot_minutes\": 30}',1),(6,7,'Neurologist','MBBS, DM (Neurology)',15,1000.00,4.9,'Specialist in migraine, epilepsy, stroke recovery, and nerve disorders.','{\"end\": \"17:00\", \"start\": \"11:00\", \"off_days\": [0], \"slot_minutes\": 30}',1);
/*!40000 ALTER TABLE `doctors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lab_bookings`
--

DROP TABLE IF EXISTS `lab_bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lab_bookings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `patient_id` int NOT NULL,
  `lab_test_id` int NOT NULL,
  `booking_date` date NOT NULL,
  `status` enum('BOOKED','SAMPLE_COLLECTED','REPORT_READY') NOT NULL DEFAULT 'BOOKED',
  `report_url` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `patient_id` (`patient_id`),
  KEY `lab_test_id` (`lab_test_id`),
  CONSTRAINT `lab_bookings_ibfk_1` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `lab_bookings_ibfk_2` FOREIGN KEY (`lab_test_id`) REFERENCES `lab_tests` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lab_bookings`
--

LOCK TABLES `lab_bookings` WRITE;
/*!40000 ALTER TABLE `lab_bookings` DISABLE KEYS */;
INSERT INTO `lab_bookings` VALUES (1,1,2,'2026-12-04','REPORT_READY','/api/lab-bookings/1/report','2026-12-08 07:39:47'),(2,1,1,'2026-12-07','SAMPLE_COLLECTED',NULL,'2026-12-08 07:39:47'),(3,2,1,'2026-12-08','BOOKED',NULL,'2026-12-08 07:39:47'),(4,3,3,'2026-12-06','REPORT_READY','/api/lab-bookings/4/report','2026-12-08 07:39:47');
/*!40000 ALTER TABLE `lab_bookings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lab_tests`
--

DROP TABLE IF EXISTS `lab_tests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lab_tests` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `turnaround_hours` int NOT NULL DEFAULT '24',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lab_tests`
--

LOCK TABLES `lab_tests` WRITE;
/*!40000 ALTER TABLE `lab_tests` DISABLE KEYS */;
INSERT INTO `lab_tests` VALUES (1,'Complete Blood Count (CBC)','Measures RBC, WBC, hemoglobin, and platelets',350.00,12),(2,'Lipid Profile','Total cholesterol, HDL, LDL, and triglycerides',650.00,24),(3,'HbA1c (Glycated Hemoglobin)','3-month average blood sugar level test',550.00,24),(4,'Liver Function Test (LFT)','SGOT, SGPT, bilirubin, and liver enzymes',700.00,24),(5,'Thyroid Profile (T3, T4, TSH)','Comprehensive thyroid hormone screening',600.00,24),(6,'Vitamin D (25-OH)','Checks vitamin D deficiency levels',950.00,36);
/*!40000 ALTER TABLE `lab_tests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medicines`
--

DROP TABLE IF EXISTS `medicines`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `medicines` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `category` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `stock` int NOT NULL DEFAULT '0',
  `expiry_date` date NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  KEY `idx_medicines_name` (`name`),
  KEY `idx_medicines_category` (`category`),
  CONSTRAINT `chk_medicine_price` CHECK ((`price` >= 0)),
  CONSTRAINT `chk_medicine_stock` CHECK ((`stock` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medicines`
--

LOCK TABLES `medicines` WRITE;
/*!40000 ALTER TABLE `medicines` DISABLE KEYS */;
INSERT INTO `medicines` VALUES (1,'Paracetamol 650mg','Pain & Fever','Antipyretic and analgesic tablets (strip of 15)',32.00,120,'2027-12-08',1),(2,'Cetirizine 10mg','Allergy','Non-drowsy antihistamine for cold & allergy',18.00,8,'2027-10-04',1),(3,'Azithromycin 250mg','Antibiotic','Broad-spectrum macrolide antibiotic',145.00,0,'2027-08-05',1),(4,'Vitamin C 500mg','Supplements','Chewable immunity booster tablets',45.00,85,'2028-01-12',1),(5,'Omeprazole 20mg','Gastro','Acid reflux and gastritis relief capsules',55.00,64,'2027-09-14',1),(6,'Amoxicillin 500mg','Antibiotic','Bacterial infection treatment capsules',110.00,40,'2027-07-06',1),(7,'Metformin 500mg','Diabetes','Blood sugar control tablets',40.00,95,'2027-10-24',1),(8,'Atorvastatin 10mg','Cardiac','Cholesterol management tablets',75.00,50,'2027-11-23',1),(9,'Amlodipine 5mg','Cardiac','Blood pressure control tablets',38.00,72,'2027-10-14',1),(10,'Ibuprofen 400mg','Pain & Fever','Anti-inflammatory pain relief tablets',35.00,60,'2027-09-24',1),(11,'Montelukast 10mg','Respiratory','Asthma and allergic rhinitis relief',120.00,25,'2027-08-25',1),(12,'Pantoprazole 40mg','Gastro','Acidity and GERD relief tablets',62.00,55,'2027-11-03',1),(13,'Vitamin D3 60000 IU','Supplements','Weekly bone & vitamin D supplement',95.00,30,'2028-02-01',1),(14,'ORS Electrolyte Pack','Hydration','Oral rehydration salts sachet',22.00,150,'2028-04-21',1),(15,'Diclofenac Gel 30g','Orthopedic','Topical pain relief gel for joints',115.00,6,'2027-06-06',1),(16,'Expired Cough Syrup','Respiratory','Sample expired item to test R8 expiry block',85.00,15,'2026-11-28',1);
/*!40000 ALTER TABLE `medicines` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `medicine_id` int NOT NULL,
  `qty` int NOT NULL,
  `price` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `medicine_id` (`medicine_id`),
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`medicine_id`) REFERENCES `medicines` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (1,1,9,2,38.00),(2,1,8,2,75.00),(3,2,1,1,32.00),(4,2,4,1,45.00),(5,3,1,1,32.00),(6,3,2,1,18.00);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `patient_id` int NOT NULL,
  `prescription_id` int DEFAULT NULL,
  `total_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status` enum('PENDING','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `patient_id` (`patient_id`),
  KEY `prescription_id` (`prescription_id`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `orders_ibfk_2` FOREIGN KEY (`prescription_id`) REFERENCES `prescriptions` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (1,1,1,226.00,'DELIVERED','2026-12-08 07:39:47'),(2,2,2,77.00,'PENDING','2026-12-08 07:39:47'),(3,1,4,50.00,'DELIVERED','2026-12-08 07:39:47');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `patients`
--

DROP TABLE IF EXISTS `patients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `patients` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `age` int DEFAULT NULL,
  `gender` enum('Male','Female','Other') DEFAULT 'Other',
  `blood_group` varchar(10) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `allergies` varchar(255) DEFAULT NULL,
  `emergency_contact` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `patients_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `patients`
--

LOCK TABLES `patients` WRITE;
/*!40000 ALTER TABLE `patients` DISABLE KEYS */;
INSERT INTO `patients` VALUES (1,8,28,'Female','O+','Indiranagar, Bengaluru','Penicillin','9811119991'),(2,9,34,'Male','A+','Koramangala, Bengaluru','None','9811119992'),(3,10,42,'Male','B+','HSR Layout, Bengaluru','Sulfa','9811119993'),(4,11,25,'Female','AB+','Whitefield, Bengaluru','None','9811119994'),(5,12,31,'Male','O-','Jayanagar, Bengaluru','Dust','9811119995');
/*!40000 ALTER TABLE `patients` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `prescription_items`
--

DROP TABLE IF EXISTS `prescription_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `prescription_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `prescription_id` int NOT NULL,
  `medicine_id` int NOT NULL,
  `dose` varchar(80) NOT NULL,
  `frequency` varchar(80) NOT NULL,
  `duration` varchar(80) NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  KEY `prescription_id` (`prescription_id`),
  KEY `medicine_id` (`medicine_id`),
  CONSTRAINT `prescription_items_ibfk_1` FOREIGN KEY (`prescription_id`) REFERENCES `prescriptions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `prescription_items_ibfk_2` FOREIGN KEY (`medicine_id`) REFERENCES `medicines` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `prescription_items`
--

LOCK TABLES `prescription_items` WRITE;
/*!40000 ALTER TABLE `prescription_items` DISABLE KEYS */;
INSERT INTO `prescription_items` VALUES (1,1,9,'5mg','Once daily','30 days',2),(2,1,8,'10mg','Once at night','30 days',2),(3,2,1,'650mg','Twice daily','5 days',1),(4,2,4,'500mg','Once daily','10 days',1),(5,3,8,'10mg','Once daily','30 days',2),(6,4,1,'650mg','Twice daily','3 days',1),(7,4,2,'10mg','Once at night','5 days',1);
/*!40000 ALTER TABLE `prescription_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `prescriptions`
--

DROP TABLE IF EXISTS `prescriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `prescriptions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `appointment_id` int NOT NULL,
  `doctor_id` int NOT NULL,
  `patient_id` int NOT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `appointment_id` (`appointment_id`),
  KEY `doctor_id` (`doctor_id`),
  KEY `patient_id` (`patient_id`),
  CONSTRAINT `prescriptions_ibfk_1` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `prescriptions_ibfk_2` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE,
  CONSTRAINT `prescriptions_ibfk_3` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `prescriptions`
--

LOCK TABLES `prescriptions` WRITE;
/*!40000 ALTER TABLE `prescriptions` DISABLE KEYS */;
INSERT INTO `prescriptions` VALUES (1,1,1,1,'Monitor BP twice daily. Low salt diet. Review after 2 weeks.','2026-12-08 07:39:47'),(2,2,5,2,'Drink plenty of warm fluids. Take rest for 3 days.','2026-12-08 07:39:47'),(3,3,1,3,'Continue cardiac medication regularly. Morning walk 30 mins.','2026-12-08 07:39:47'),(4,6,5,1,'Avoid cold beverages. Review if fever persists beyond 3 days.','2026-12-08 07:39:47');
/*!40000 ALTER TABLE `prescriptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `doctor_id` int NOT NULL,
  `patient_id` int NOT NULL,
  `rating` int NOT NULL,
  `comment` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `doctor_id` (`doctor_id`),
  KEY `patient_id` (`patient_id`),
  CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE,
  CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_review_rating` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
INSERT INTO `reviews` VALUES (1,1,1,5,'Dr. Rao explained everything clearly and listened patiently.','2026-12-08 07:39:47'),(2,1,3,5,'Very thorough cardiac checkup and punctual.','2026-12-08 07:39:47'),(3,5,2,5,'Quick diagnosis and effective prescription for fever.','2026-12-08 07:39:47'),(4,2,4,5,'Skin rash cleared up within a week. Highly recommended!','2026-12-08 07:39:47');
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `role` enum('ADMIN','DOCTOR','PATIENT','PHARMACIST') NOT NULL DEFAULT 'PATIENT',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Admin User','admin@medicare.in','$2a$10$h9iiyzCYwLsVHTS6v89VMun8VKlX42itLWOib.jhtvufJNlFprv0i','9800000001','ADMIN',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(2,'Dr. Ananya Rao','dr.rao@medicare.in','$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai','9800000002','DOCTOR',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(3,'Dr. Vikram Khan','dr.vikram@medicare.in','$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai','9800000003','DOCTOR',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(4,'Dr. Meera Iyer','dr.meera@medicare.in','$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai','9800000004','DOCTOR',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(5,'Dr. Arjun Nair','dr.arjun@medicare.in','$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai','9800000005','DOCTOR',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(6,'Dr. Kavya Shah','dr.kavya@medicare.in','$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai','9800000006','DOCTOR',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(7,'Dr. Rohit Das','dr.rohit@medicare.in','$2a$10$8GDoUAjLC2OVJI4jCetTSuRh22VMSslIiDY5q//fcvS8c.HILO8Ai','9800000007','DOCTOR',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(8,'Priya Patel','priya@medicare.in','$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi','9811111111','PATIENT',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(9,'Aarav Sharma','aarav@medicare.in','$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi','9811111112','PATIENT',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(10,'Rohan Mehta','rohan@medicare.in','$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi','9811111113','PATIENT',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(11,'Sneha Reddy','sneha@medicare.in','$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi','9811111114','PATIENT',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(12,'Karthik Verma','karthik@medicare.in','$2a$10$m14pyJVU9Zr06d.paoePI.YOXhwPjUrZcRMZlggf3/a75RYrzaBxi','9811111115','PATIENT',1,'2026-12-08 07:39:47','2026-12-08 07:39:47'),(13,'Rajesh Kumar','pharma@medicare.in','$2a$10$XjYSkcfKMIe9HbNOq31u8eqB9f1H3g4noIih4MJAbV6WzjT4Ur9W2','9822222221','PHARMACIST',1,'2026-12-08 07:39:47','2026-12-08 07:39:47');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-08 13:09:57
