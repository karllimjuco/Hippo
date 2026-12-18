import java.io.*;import java.util.*;import java.security.*;import java.security.cert.X509Certificate;
import com.android.apksig.*;
class Sign{
 public static void main(String[] args)throws Exception{
 char[] pass=System.getenv("HIPPO_PASSWORD").toCharArray();KeyStore ks=KeyStore.getInstance("PKCS12");try(InputStream in=new FileInputStream(args[0])){ks.load(in,pass);}
 var config=new ApkSigner.SignerConfig.Builder("hippo",(PrivateKey)ks.getKey("hippo",pass),List.of((X509Certificate)ks.getCertificate("hippo"))).build();
 File out=new File(args[2]);new ApkSigner.Builder(List.of(config)).setInputApk(new File(args[1])).setOutputApk(out).setMinSdkVersion(26).setV1SigningEnabled(false).setV4SigningEnabled(false).build().sign();
 var check=new ApkVerifier.Builder(out).setMinCheckedPlatformVersion(26).build().verify();
 System.out.println("Verified "+check.isVerified()+" v2 "+check.isVerifiedUsingV2Scheme()+" v3 "+check.isVerifiedUsingV3Scheme()+" "+check.getErrors());if(!check.isVerified())System.exit(1);
 }
}


