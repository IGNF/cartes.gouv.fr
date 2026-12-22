<qgis version="3.10.3-A Coruña">
 <renderer-v2 type="RuleRenderer">
  <rules key="{r}">
   <rule key="{a}" filter="TYPEPSC = '07' AND STYPEPSC IN ('00', '01', '02', '03')" label="07-01 à 03 - Patrimoine à protéger" symbol="0"/>
   <rule key="{b}" filter="TYPEPSC = '07' AND STYPEPSC IN ('04', '05')" label="07-04 à 05 - Éléments de paysage" symbol="1"/>
   <rule key="{c}" filter="TYPEPSC = '15' AND STYPEPSC IN ('00')" label="15 - Règles d'implantation" symbol="2"/>
  </rules>
  <symbols>
   <symbol type="line" name="0"><layer class="SimpleLine"><prop k="line_color" v="255,0,0,255"/><prop k="line_width" v="2"/><prop k="line_width_unit" v="Pixel"/></layer></symbol>
   <symbol type="line" name="1"><layer class="SimpleLine"><prop k="line_color" v="0,255,0,255"/><prop k="line_width" v="2"/><prop k="line_width_unit" v="Pixel"/></layer></symbol>
   <symbol type="line" name="2"><layer class="SimpleLine"><prop k="line_color" v="0,0,255,255"/><prop k="line_width" v="2"/><prop k="line_width_unit" v="Pixel"/></layer></symbol>
  </symbols>
 </renderer-v2>
</qgis>
