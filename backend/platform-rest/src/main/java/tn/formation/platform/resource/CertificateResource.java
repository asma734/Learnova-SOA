package tn.formation.platform.resource;

import jakarta.ws.rs.*;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import tn.formation.platform.service.AuthSecurity;
import tn.formation.platform.service.PlatformService.Failure;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import javax.xml.stream.*;
import java.io.StringReader;

/** REST facade for the SOAP certificate service. */
@Path("/api/certificates") @Produces(MediaType.APPLICATION_JSON) @Consumes(MediaType.APPLICATION_JSON)
public class CertificateResource {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final String endpoint=System.getenv().getOrDefault("CERT_SOAP_URL","http://127.0.0.1:8086/certificates");
    private final String internalCertificatesUrl=System.getenv().getOrDefault("CERT_INTERNAL_URL","http://127.0.0.1:8087/internal/certificates");
    private final String usersUrl=System.getenv().getOrDefault("LEARNOVA_USERS_URL","http://127.0.0.1:8091/api/users");
    private final String coursesUrl=System.getenv().getOrDefault("LEARNOVA_COURSES_URL","http://127.0.0.1:8092/api/courses");
    private final String student=System.getenv().getOrDefault("DEMO_STUDENT_ID","1");
    private static String xml(String s) { return s.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;").replace("\"","&quot;").replace("'","&apos;"); }
    private static String enc(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8).replace("+", "%20"); }

    private List<Map<String,String>> call(String operation,Map<String,String> fields) {
        StringBuilder body=new StringBuilder("<s:Envelope xmlns:s=\"http://schemas.xmlsoap.org/soap/envelope/\"><s:Body><c:"+operation+" xmlns:c=\"http://cert.formation.tn/\">");
        fields.forEach((k,v) -> body.append('<').append(k).append('>').append(xml(v)).append("</").append(k).append('>'));
        body.append("</c:").append(operation).append("></s:Body></s:Envelope>");
        try {
            var request=HttpRequest.newBuilder(URI.create(endpoint)).timeout(Duration.ofSeconds(8))
                    .header("Content-Type","text/xml; charset=utf-8").header("SOAPAction","\"\"")
                    .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build();
            var response=HTTP.send(request,HttpResponse.BodyHandlers.ofString());
            String content=response.body();
            if(response.statusCode()!=200) {
                if(content.contains("ALREADY_EXISTS")) throw new Failure(409,"Certificat existant");
                if(content.contains("NOT_COMPLETED")) throw new Failure(422,"Cours ou quiz non validé");
                if(content.contains("NOT_FOUND")||content.contains("INVALID_ID")) throw new Failure(404,"Ressource introuvable");
                if(content.contains("INVALID_INPUT")) throw new Failure(400,"Entrée invalide");
                throw new Failure(500,"Erreur du service SOAP");
            }
            var reader=XMLInputFactory.newFactory().createXMLStreamReader(new StringReader(content));
            var results=new ArrayList<Map<String,String>>(); Map<String,String> current=null; String field=null;
            while(reader.hasNext()) {
                int event=reader.next();
                if(event==XMLStreamConstants.START_ELEMENT) {
                    String name=reader.getLocalName();
                    if(name.equals("return")) { current=new LinkedHashMap<>(); results.add(current); }
                    else if(current!=null) { field=name; current.put(field,reader.getElementText()); field=null; }
                } else if(event==XMLStreamConstants.CHARACTERS && current!=null && !reader.isWhiteSpace()) {
                    current.merge("value",reader.getText(),String::concat);
                } else if(event==XMLStreamConstants.END_ELEMENT && reader.getLocalName().equals("return")) current=null;
            }
            reader.close(); return results;
        } catch(Failure e) { throw e; } catch(Exception e) { throw new Failure(500,"Service SOAP indisponible"); }
    }

    private String fetchField(String baseUrl, String id, String field) {
        if (id == null || id.isBlank()) return "";
        try {
            var req = HttpRequest.newBuilder(URI.create(baseUrl + "/" + enc(id))).timeout(Duration.ofSeconds(4))
                    .header("X-Learnova-Internal", AuthSecurity.internalSecret()).GET().build();
            var res = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200) return "";
            JsonNode node = JSON.readTree(res.body());
            return node.path(field).asText("");
        } catch (Exception ignored) {
            return "";
        }
    }

    private Map<String, String> fetchCertificateByCode(String code) {
        try {
            var req = HttpRequest.newBuilder(URI.create(internalCertificatesUrl + "/" + enc(code)))
                    .timeout(Duration.ofSeconds(4))
                    .header("X-Learnova-Internal", AuthSecurity.internalSecret()).GET().build();
            var res = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 404) return null;
            if (res.statusCode() != 200) throw new Failure(502, "Service certificat indisponible");
            JsonNode node = JSON.readTree(res.body());
            var certificate = new LinkedHashMap<String, String>();
            for (String field : List.of("id", "studentId", "courseId", "code", "issuedAt", "status")) {
                if (node.hasNonNull(field)) certificate.put(field, node.path(field).asText());
            }
            return certificate;
        } catch (Failure failure) {
            throw failure;
        } catch (Exception error) {
            throw new Failure(502, "Service certificat indisponible");
        }
    }

    private Map<String, String> enrich(Map<String, String> cert) {
        var out = new LinkedHashMap<String, String>(cert);
        String studentName = fetchField(usersUrl, cert.get("studentId"), "name");
        String courseTitle = fetchField(coursesUrl, cert.get("courseId"), "title");
        if (!studentName.isEmpty()) out.put("studentName", studentName);
        if (!courseTitle.isEmpty()) out.put("courseTitle", courseTitle);
        String status = cert.getOrDefault("status", "VALID");
        out.put("status", status.isBlank() ? "VALID" : status.toUpperCase(Locale.ROOT));
        return out;
    }

    private Map<String, String> publicView(Map<String, String> cert) {
        var out = new LinkedHashMap<String, String>();
        out.put("id", cert.getOrDefault("id", ""));
        out.put("code", cert.getOrDefault("code", ""));
        out.put("issuedAt", cert.getOrDefault("issuedAt", ""));
        out.put("status", cert.getOrDefault("status", "VALID"));
        if (cert.containsKey("studentName")) out.put("studentName", cert.get("studentName"));
        if (cert.containsKey("courseTitle")) out.put("courseTitle", cert.get("courseTitle"));
        return out;
    }

    private String selectedStudent(String value) {
        return value==null||value.isBlank()?student:value;
    }

    private String resolveStudent(ContainerRequestContext req, String requestedStudentId) {
        if (Boolean.TRUE.equals(req.getProperty("learnova.internal"))) {
            return selectedStudent(requestedStudentId);
        }
        String authStudent = (String) req.getProperty("learnova.studentId");
        if (authStudent != null && !authStudent.isBlank()) {
            if (requestedStudentId != null && !requestedStudentId.isBlank() && !authStudent.equals(requestedStudentId)) {
                throw new Failure(403, "Access denied to another student's certificates.");
            }
            return authStudent;
        }
        return selectedStudent(requestedStudentId);
    }

    @GET public Object list(@QueryParam("studentId") String studentId, @Context ContainerRequestContext req) {
        var list = call("listCertificates",Map.of("studentId",resolveStudent(req, studentId)));
        return list.stream().map(this::enrich).toList();
    }

    @POST public Response generate(JsonNode body, @Context ContainerRequestContext req) {
        String course=body==null?"":body.path("courseId").asText("");
        if(course.isBlank()) throw new Failure(400,"courseId obligatoire");
        String studentId=resolveStudent(req, body.path("studentId").asText(""));
        var fields=new LinkedHashMap<String,String>();
        fields.put("studentId",studentId); fields.put("courseId",course);
        var result=call("generateCertificate",fields);
        if(result.isEmpty()) throw new Failure(500,"Réponse SOAP invalide");
        return Response.status(201).entity(enrich(result.get(0))).build();
    }

    @GET @Path("{id}") public Object get(@PathParam("id") String id, @QueryParam("studentId") String studentId, @Context ContainerRequestContext req) {
        if(!id.matches("[0-9]+")) throw new Failure(400,"Identifiant invalide");
        var result=call("getCertificate",Map.of("certificateId",id));
        if(result.isEmpty()) throw new Failure(404,"Certificat introuvable");
        var cert = result.get(0);
        String effectiveStudent = resolveStudent(req, studentId);
        if (!Boolean.TRUE.equals(req.getProperty("learnova.internal")) && !effectiveStudent.equals(cert.get("studentId"))) {
            throw new Failure(403, "Accès refusé à ce certificat");
        }
        if (studentId != null && !studentId.isBlank() && !studentId.equals(cert.get("studentId"))) {
            throw new Failure(403, "Accès refusé à ce certificat");
        }
        return enrich(cert);
    }

    @GET @Path("verify/{code}") public Object verify(@PathParam("code") String code) {
        String trimmed = code == null ? "" : code.trim();
        if (trimmed.isEmpty() || !trimmed.matches("^[A-Za-z0-9-]{4,64}$")) {
            throw new Failure(400, "Invalid certificate code format.");
        }
        Map<String, String> found = fetchCertificateByCode(trimmed);
        if (found == null) return Map.of("valid", false, "status", "NOT_FOUND");
        Map<String, String> cert = enrich(found);
        String status = cert.getOrDefault("status", "VALID");
        boolean soapValid = false;
        if ("VALID".equalsIgnoreCase(status)) {
            var verified = call("verifyCertificate", Map.of("certificateCode", trimmed));
            soapValid = !verified.isEmpty() && "true".equals(verified.get(0).getOrDefault("value", ""));
        }
        var response = new LinkedHashMap<String, Object>();
        response.put("valid", soapValid);
        response.put("status", soapValid ? "VALID" : ("VALID".equalsIgnoreCase(status) ? "INVALID" : status));
        response.put("certificate", publicView(cert));
        return response;
    }
}
