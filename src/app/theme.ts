import { createTheme, MantineColorsTuple } from "@mantine/core";

const agriGreen: MantineColorsTuple = [
  "#EAF3DE", "#C0DD97", "#97C459", "#7ab830", "#639922",
  "#4f7d1b", "#3B6D11", "#27500A", "#1a3607", "#0f2004",
];

const agriTeal: MantineColorsTuple = [
  "#E1F5EE", "#9FE1CB", "#5DCAA5", "#2db88a", "#1D9E75",
  "#148862", "#0F6E56", "#085041", "#04342C", "#021f1a",
];

export const theme = createTheme({
  primaryColor: "agriGreen",
  colors: { agriGreen, agriTeal },
  fontFamily: "'Plus Jakarta Sans', 'Segoe UI', sans-serif",
  headings: { fontFamily: "'Plus Jakarta Sans', 'Segoe UI', sans-serif" },
  defaultRadius: "md",
  components: {
    Button: { defaultProps: { radius: "md" } },
    Card: { defaultProps: { radius: "md", withBorder: true } },
  },
});
