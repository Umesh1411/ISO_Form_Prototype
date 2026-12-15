package educampus

import org.springframework.stereotype.Service
import groovy.json.JsonOutput
import java.nio.file.Files
import java.nio.file.Path

@Service
class ExportService {

    File resolveRepoFile(String relativePath) {
        List<File> candidates = [
            new File(new File(".").canonicalFile, relativePath),
            new File(new File(".").canonicalFile.parentFile, relativePath),
            new File(System.getProperty("user.dir"), relativePath),
            new File(new File(System.getProperty("user.dir")).parentFile, relativePath)
        ]
        File found = candidates.find { it != null && it.exists() }
        if (!found) {
            throw new FileNotFoundException("Could not locate required file: ${relativePath}")
        }
        return found.canonicalFile
    }

    byte[] generateExactDocx(String formId, Map savedFile, List records) {
        Path tempJson = Files.createTempFile("grails_payload_", ".json")
        Path tempOut = Files.createTempFile("grails_out_", ".docx")

        try {
            def payload = [
                form_id: formId,
                saved_file: savedFile ?: [:],
                records: records ?: []
            ]
            tempJson.toFile().setText(JsonOutput.toJson(payload), "UTF-8")

            File script = resolveRepoFile("backend/src/services/docx_generator.py")

            ProcessBuilder pb = new ProcessBuilder("python", script.canonicalPath, tempJson.toFile().canonicalPath, tempOut.toFile().canonicalPath)
            pb.redirectErrorStream(true)
            Process process = pb.start()
            String procOut = process.inputStream.getText("UTF-8")
            int exitCode = process.waitFor()

            if (exitCode != 0) {
                throw new RuntimeException("Docx generation failed (exit ${exitCode}): " + procOut)
            }

            return Files.readAllBytes(tempOut)
        } finally {
            Files.deleteIfExists(tempJson)
            Files.deleteIfExists(tempOut)
        }
    }
}
