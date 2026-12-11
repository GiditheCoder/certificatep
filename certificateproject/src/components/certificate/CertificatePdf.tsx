import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import StateLogo from "@/images/owode.jpeg";
import Borderside from "@/images/border.png";
import type { Signatory } from "@/types/api";
import { CERTIFICATE_DATE, ORGANIZATION_LOCATION, resolveImageSource, type CertificateView } from "./certificateView";

const styles = StyleSheet.create({
  page: { padding: 0, backgroundColor: "#ffffff", color: "#26332a", fontFamily: "Helvetica" },
  frame: { flex: 1, borderWidth: 3, borderColor: "#11860f", padding: 18, position: "relative" },
  corner: { position: "absolute", width: 76, height: 76 },
  content: { flex: 1, position: "relative", zIndex: 1 },
  watermarkPattern: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 0, overflow: "hidden" },
  watermarkLine: { position: "absolute", color: "#11860f", opacity: 0.1, fontSize: 14, fontFamily: "Helvetica-Bold" },
  header: { alignItems: "center" },
  applicantBlock: { alignItems: "center", width: "100%", marginTop: 10 },
  applicantImages: {
    width: 380,
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    columnGap: 48,
    alignItems: "center",
  },
  applicantPhoto: { width: 88, height: 102, padding: 4, borderWidth: 1, borderColor: "#9cb99f", objectFit: "cover" },
  noPhoto: { justifyContent: "center", alignItems: "center", backgroundColor: "#f3f4f6" },
  noPhotoText: { fontSize: 8, color: "#718078" },
  officeCaption: { marginTop: 6, color: "#b21e1e", fontSize: 9, fontFamily: "Helvetica-Bold", textAlign: "center" },
  organization: {
    marginTop: 6,
    color: "#111111",
    fontSize: 19,
    lineHeight: 1.2,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    textTransform: "uppercase",
  },
  organizationLocation: { marginTop: 3, fontSize: 9, fontFamily: "Helvetica-Bold", textAlign: "center" },
  certificateReference: { marginTop: 2, fontSize: 8, fontFamily: "Helvetica-Bold", textAlign: "center" },
  qrCode: { width: 88, height: 88 },
  certificateType: { marginTop: 16, color: "#ff0000", fontSize: 30, textAlign: "center", fontFamily: "Times-Roman" },
  body: { marginTop: 20, alignItems: "center" },
  bodyText: { marginTop: 6, fontSize: 12, fontWeight: 500, lineHeight: 1.6, textAlign: "center" },
  emphasized: { fontFamily: "Helvetica-Bold" },
  holderName: { fontSize: 16 },
  issuanceText: { marginTop: 18, fontSize: 12, fontWeight: 500, lineHeight: 1.6, textAlign: "center" },
  signatures: {
    marginTop: "auto",
    paddingTop: 26,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  signatory: { width: 220, alignItems: "center" },
  signatureImage: { width: 110, height: 45, marginBottom: 5, objectFit: "contain" },
  signatureRule: { width: "100%", borderBottomWidth: 1, borderBottomColor: "#26332a" },
  signatoryTitle: { marginTop: 5, fontSize: 8, color: "#55705c", textAlign: "center", textTransform: "uppercase" },
  stateSeal: { width: 82, height: 82, objectFit: "contain" },
});

const CORNERS = [
  { top: -9, left: -9, transform: "rotate(90deg)" },
  { top: -9, right: -9, transform: "rotate(90deg) scaleY(-1)" },
  { bottom: -9, left: -9, transform: "rotate(90deg) scaleX(-1)" },
  { bottom: -9, right: -9, transform: "rotate(270deg)" },
];

const watermarkPositions = (label: string) => {
  const labelWidth = Math.max(32, label.length * 9.5);
  const columnSpacing = labelWidth + 20;
  const columnCount = Math.ceil(530 / columnSpacing) + 1;
  return Array.from({ length: 20 }, (_, row) =>
    Array.from({ length: columnCount }, (_, column) => ({
      key: `${row}-${column}`,
      left: column * columnSpacing - (row % 2 === 1 ? columnSpacing / 2 : 0),
      top: 8 + row * 42,
      width: labelWidth,
    }))
  ).flat();
};

interface CertificatePdfProps {
  view: CertificateView;
  signatory: Signatory | null | undefined;
  /** QR code image as a data URL. */
  qrCode: string;
}

/** A4 PDF version of the Certificate of Origin. */
const CertificatePdf = ({ view, signatory, qrCode }: CertificatePdfProps) => {
  const watermark = view.lgaName.toUpperCase();
  const applicantImage = resolveImageSource(view.passport);
  const chairmanSignature = resolveImageSource(signatory?.chairmanSignature);
  const secretarySignature = resolveImageSource(signatory?.secretarySignature);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.frame}>
          {CORNERS.map((position) => (
            <Image key={position.transform} src={Borderside} style={{ ...styles.corner, ...position }} />
          ))}
          <View style={styles.watermarkPattern}>
            {watermarkPositions(watermark).map(({ key, ...position }) => (
              <Text key={key} wrap={false} style={[styles.watermarkLine, position]}>
                {watermark}
              </Text>
            ))}
          </View>

          <View style={styles.content}>
            <View style={styles.header}>
              <Image src={StateLogo} style={styles.stateSeal} />
              <Text style={styles.organization}>{view.lgaName} Local Government</Text>
              <Text style={styles.organizationLocation}>{ORGANIZATION_LOCATION.toUpperCase()}</Text>
              {view.certificateRef && <Text style={styles.certificateReference}>{view.certificateRef}</Text>}
              <View style={styles.applicantBlock}>
                <Text style={styles.officeCaption}>OFFICE OF THE CHAIRMAN</Text>
                <View style={styles.applicantImages}>
                  {applicantImage ? (
                    <Image src={applicantImage} style={styles.applicantPhoto} />
                  ) : (
                    <View style={[styles.applicantPhoto, styles.noPhoto]}>
                      <Text style={styles.noPhotoText}>No Photo</Text>
                    </View>
                  )}
                  <Image src={qrCode} style={styles.qrCode} />
                </View>
              </View>
            </View>

            <Text style={styles.certificateType}>Certificate of Origin</Text>

            <View style={styles.body}>
              <Text style={styles.bodyText}>This is to certify that from enquiry made</Text>
              <Text style={[styles.bodyText, styles.emphasized, styles.holderName]}>{view.fullNames},</Text>
              <Text style={styles.bodyText}>whose photograph passport is affixed above and who resides at</Text>
              <Text style={[styles.bodyText, styles.emphasized]}>{view.currentAddress}</Text>
              <Text style={styles.bodyText}>
                is a native of <Text style={styles.emphasized}>{view.nativeTown}</Text>
                {view.nativePollingUnit && view.nativePoliticalWard ? (
                  <>
                    {" "}within Polling Unit <Text style={styles.emphasized}>{view.nativePollingUnit}</Text> of{" "}
                    <Text style={styles.emphasized}>{view.nativePoliticalWard}</Text>
                  </>
                ) : null}{" "}
                of
              </Text>
              <Text style={styles.bodyText}>{view.lgaName} Local Government Area of Ogun State, Nigeria.</Text>
              <Text style={styles.issuanceText}>
                This Certificate of Origin is issued today under my hand and the public seal of {view.lgaName} Local
                Government at Owode this day {CERTIFICATE_DATE}.
              </Text>
            </View>

            <View style={styles.signatures}>
              <View style={styles.signatory}>
                {chairmanSignature && <Image src={chairmanSignature} style={styles.signatureImage} />}
                <View style={styles.signatureRule} />
                <Text style={styles.signatoryTitle}>Executive Chairman</Text>
              </View>
              <View style={styles.signatory}>
                {secretarySignature && <Image src={secretarySignature} style={styles.signatureImage} />}
                <View style={styles.signatureRule} />
                <Text style={styles.signatoryTitle}>Secretary to the Local Government</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
};

export default CertificatePdf;
