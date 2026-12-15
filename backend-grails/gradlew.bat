@rem EduCampus ISO Grails Gradle Wrapper
@echo off
set GRADLE_BAT=C:\Users\HP\.gradle\wrapper\dists\gradle-8.12-all\ejduaidbjup3bmmkhw3rie4zb\gradle-8.12\bin\gradle.bat
if exist "%GRADLE_BAT%" (
    "%GRADLE_BAT%" %*
) else (
    gradle %*
)
