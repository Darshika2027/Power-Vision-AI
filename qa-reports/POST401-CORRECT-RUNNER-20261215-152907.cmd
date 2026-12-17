@echo off
set "SPRING_APPLICATION_JSON={"logging":{"level":{"org.springframework.security":"TRACE","PowerVisionAI.backend.security":"TRACE"}}}"
cd /d "C:\Users\gowry\Desktop\PowerAI\backend"
call mvnw.cmd spring-boot:run
