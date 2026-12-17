@echo off
cd /d "C:\Users\gowry\Desktop\PowerAI\backend"
call mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--logging.level.org.springframework.security=TRACE --logging.level.PowerVisionAI.backend.security=TRACE"
