import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.io.IOException;

public class Lab {
    static final List<String> warnings = new ArrayList<>();
    static Map<String,String> row(String... pairs) {
        Map<String,String> m = new LinkedHashMap<>();
        for(int i=0;i<pairs.length;i+=2) m.put(pairs[i],pairs[i+1]);
        return m;
    }
    static List<Map<String,String>> read(Path dir, String file, String header) throws IOException {
        Path path=dir.resolve(file);
        if(Files.size(path)>1_000_000) throw new IOException("Fixture too large: "+file);
        List<String> lines=Files.readAllLines(path, StandardCharsets.UTF_8);
        if(lines.isEmpty() || !lines.get(0).equals(header)) throw new IOException("Invalid header: "+file);
        String[] keys=header.split("\t");
        List<Map<String,String>> result=new ArrayList<>();
        Set<String> ids=new HashSet<>();
        for(int n=1;n<lines.size();n++){
            String[] fields=lines.get(n).split("\t",-1);
            if(fields.length!=keys.length || !fields[0].matches("[A-Z]+-[0-9]+") || !ids.add(fields[0])){
                warnings.add(file+" line "+(n+1)+": rejected malformed or duplicate record"); continue;
            }
            Map<String,String> r=new LinkedHashMap<>();
            for(int i=0;i<keys.length;i++) r.put(keys[i],fields[i].strip());
            result.add(r);
        }
        return result;
    }
    static boolean one(String value,String... options){return Arrays.asList(options).contains(value);}
    static int number(String s,int min,int max){
        try{int n=Integer.parseInt(s);return n>=min && n<=max?n:-1;}catch(NumberFormatException e){return -1;}
    }
    static long count(List<Map<String,String>> rows,String field,String value){
        return rows.stream().filter(r->value.equals(r.get(field))).count();
    }
    static Map<String,String> find(List<Map<String,String>> rows,String id){
        return rows.stream().filter(r->id.equals(r.get("id"))).findFirst().orElse(Map.of());
    }
    static String json(Object value){
        if(value instanceof Map<?,?> m){
            StringJoiner j=new StringJoiner(",","{","}");
            m.entrySet().stream().sorted(Comparator.comparing(e->String.valueOf(e.getKey()))).forEach(e->j.add(json(e.getKey())+":"+json(e.getValue())));return j.toString();
        }
        if(value instanceof Collection<?> c){
            StringJoiner j=new StringJoiner(",","[","]");c.forEach(v->j.add(json(v)));return j.toString();
        }
        if(value instanceof Number || value instanceof Boolean)return value.toString();
        StringBuilder s=new StringBuilder("\"");
        for(char c: String.valueOf(value).toCharArray()){
            if(c=='"' || c=='\\')s.append('\\').append(c);
            else if(c<32 || c=='<' || c=='>' || c=='&' || c==0x2028 || c==0x2029)s.append(String.format("\\u%04x",(int)c));
            else s.append(c);
        }
        return s.append('"').toString();
    }
    static void check(boolean ok,String name){
        if(!ok)throw new AssertionError(name);System.out.println("PASS "+name);
    }
    public static void main(String[] args) throws IOException {
        Path input=Path.of(args.length>0?args[0]:"fixtures");
        Map<String,Object> data=build(input);
        if(args.length>1 && args[1].equals("--test")){test(input,data);return;}
        Path output=Path.of(args.length>1?args[1]:"docs/data.js");
        Files.writeString(output,"window.LAB_DATA = "+json(data)+";\n",StandardCharsets.UTF_8);
        System.out.println("Wrote "+output+"; input warnings="+warnings.size());
    }
    static void health(Map<String,String> d){
        int disk=number(d.get("freeGB"),0,100000), errors=number(d.get("errors"),0,100000);
        String state;
        if("No".equals(d.get("online")))state="Offline";
        else if(!"Yes".equals(d.get("online")) || disk<0 || errors<0 || !one(d.get("service"),"Running","Stopped"))state="Unknown";
        else if(disk<20 || errors>=3 || "Stopped".equals(d.get("service")))state="Attention";
        else state="Healthy";
        d.put("health",state);
    }
    static void triage(Map<String,String> t,Map<String,String> d){
        int impact=number(t.get("impact"),1,3), urgency=number(t.get("urgency"),1,3);
        boolean valid=impact>0 && urgency>0 && !t.get("subject").isBlank()
            && !t.get("client").isBlank() && one(t.get("status"),"Open","Investigating","Resolved")
            && one(t.get("category"),"Connectivity","Service","Storage","Security","Deployment","Help")
            && !d.isEmpty() && t.get("client").equals(d.get("client"));
        boolean security="Security".equals(t.get("category"));
        String priority=!valid?"Unknown":security || impact+urgency>=6?"P1":impact+urgency>=4?"P2":"P3";
        boolean escalate=!valid || security || "P1".equals(priority) || "Offline".equals(d.get("health")) || "Unknown".equals(d.get("health"));
        t.put("priority",priority);t.put("escalate",escalate?"Yes":"No");
        t.put("reason",!valid?"Incomplete or inconsistent record: verify intake":security?"Security concern: route to security team": "Offline".equals(d.get("health"))?"Endpoint offline: verify scope and escalate": "Unknown".equals(d.get("health"))?"Endpoint evidence unknown: verify and escalate": "P1".equals(priority)?"High impact and urgency: notify lead":"Follow standard support workflow");
    }
    static Map<String,Object> build(Path dir)throws IOException{
        warnings.clear();
        var devices=read(dir,"devices.tsv","id\tclient\tonline\tfreeGB\tservice\terrors");
        devices.forEach(Lab::health);
        var tickets=read(dir,"tickets.tsv","id\tclient\tdevice\tsubject\timpact\turgency\tcategory\tstatus");
        tickets.forEach(t->triage(t,find(devices,t.get("device"))));
        var deployments=read(dir,"deployments.tsv","id\tdevice\tapplication\tmode\tstatus\tdetail");
        for(var d:deployments){
            if(find(devices,d.get("device")).isEmpty() || !one(d.get("status"),"Preview","Success","Failure")
                || !((d.get("mode").equals("Preview") && d.get("status").equals("Preview")) ||
                     (d.get("mode").equals("Simulate") && one(d.get("status"),"Success","Failure")))){
                d.put("status","Unknown");warnings.add(d.get("id")+": deployment evidence invalid");
            }
        }
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("tickets",tickets);result.put("devices",devices);result.put("deployments",deployments);
        result.put("metrics",Map.of("tickets",tickets.size(),"open",tickets.stream().filter(t->!"Resolved".equals(t.get("status"))).count(),
            "p1",count(tickets,"priority","P1"),"escalations",count(tickets,"escalate","Yes"),
            "offline",count(devices,"health","Offline"),"healthy",count(devices,"health","Healthy"),"failed",count(deployments,"status","Failure")));
        result.put("warnings",List.copyOf(warnings));return result;
    }
    @SuppressWarnings("unchecked")
    static void test(Path dir,Map<String,Object> data)throws IOException{
        var tickets=(List<Map<String,String>>)data.get("tickets");
        var devices=(List<Map<String,String>>)data.get("devices");
        var deps=(List<Map<String,String>>)data.get("deployments");
        check(find(tickets,"SD-101").get("priority").equals("P1") && find(tickets,"SD-103").get("priority").equals("P2") && find(tickets,"SD-105").get("priority").equals("P3"),"priority P1/P2/P3");
        var invalid=new LinkedHashMap<>(find(tickets,"SD-101"));invalid.put("urgency","");
        triage(invalid,find(devices,"WS-01"));check(invalid.get("priority").equals("Unknown") && invalid.get("escalate").equals("Yes"),"missing urgency fails safe");
        invalid.put("urgency","9");triage(invalid,find(devices,"WS-01"));check(invalid.get("priority").equals("Unknown"),"invalid urgency");
        check(find(tickets,"SD-104").get("escalate").equals("Yes"),"security escalation");
        check(find(devices,"WS-01").get("health").equals("Offline"),"offline endpoint");
        check(find(deps,"DEP-03").get("status").equals("Failure"),"simulated installation failure");
        check(tickets.size()==7 && count(tickets,"priority","P1")==2 && count(devices,"health","Healthy")==2 && count(deps,"status","Failure")==1,"fixture dashboard counts");
        Path temp=Files.createTempDirectory("sd-test");
        try{
            Files.writeString(temp.resolve("bad.tsv"),"id\tvalue\nX-01\tok\nX-01\tdup\nX-02\n");
            warnings.clear();check(read(temp,"bad.tsv","id\tvalue").size()==1 && warnings.size()==2,"malformed and duplicate rows rejected");
        }finally{Files.deleteIfExists(temp.resolve("bad.tsv"));Files.deleteIfExists(temp);}
    }
}
